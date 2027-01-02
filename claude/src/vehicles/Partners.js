// Partner marks drawn as vectors. Their owner, Ziomek, agreed to have them in the game.
const SIDE = {
  S: [[[12, 0], [58, 0], [70, 12], [70, 32], [46, 32], [46, 21], [24, 21], [24, 39], [58, 39], [70, 51], [70, 88], [58, 100], [12, 100], [0, 88], [0, 68], [24, 68], [24, 79], [46, 79], [46, 60], [12, 60], [0, 48], [0, 12]]],
  I: [[[0, 0], [25, 0], [25, 100], [0, 100]]],
  D: [[[0, 0], [58, 0], [70, 12], [70, 88], [58, 100], [0, 100]], [[25, 22], [46, 22], [46, 78], [25, 78]]],
  E: [[[0, 0], [66, 0], [66, 22], [25, 22], [25, 39], [59, 39], [59, 60], [25, 60], [25, 78], [66, 78], [66, 100], [0, 100]]],
  F: [[[0, 0], [66, 0], [66, 22], [25, 22], [25, 41], [59, 41], [59, 62], [25, 62], [25, 100], [0, 100]]],
  O: [[[12, 0], [58, 0], [70, 12], [70, 88], [58, 100], [12, 100], [0, 88], [0, 12]], [[25, 22], [46, 22], [46, 78], [25, 78]]],
  R: [[[0, 0], [58, 0], [70, 12], [70, 50], [61, 58], [70, 67], [70, 100], [45, 100], [45, 68], [25, 68], [25, 100], [0, 100]], [[25, 22], [46, 22], [46, 46], [25, 46]]],
  C: [[[12, 0], [58, 0], [70, 12], [70, 36], [46, 36], [46, 22], [25, 22], [25, 78], [46, 78], [46, 64], [70, 64], [70, 88], [58, 100], [12, 100], [0, 88], [0, 12]]],
}
const WIDE = {
  M: [[[0, 0], [88, 0], [100, 12], [100, 70], [79, 70], [79, 19], [61, 19], [61, 70], [40, 70], [40, 19], [21, 19], [21, 70], [0, 70]]],
  A: [[[8, 0], [100, 0], [100, 70], [74, 70], [74, 51], [26, 51], [26, 70], [0, 70], [0, 8]], [[26, 19], [74, 19], [74, 33], [26, 33]]],
  N: [[[0, 0], [34, 0], [74, 40], [74, 0], [100, 0], [100, 70], [68, 70], [26, 29], [26, 70], [0, 70]]],
  D: [[[0, 0], [90, 0], [100, 10], [100, 46], [76, 70], [0, 70]], [[26, 19], [74, 19], [74, 38], [61, 51], [26, 51]]],
}
const trace = (g, rings, x = 0) => { for (const r of rings) { r.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a, b)); g.closePath() } }
// Text stretched to an exact box
function fit(g, text, x, y, w, h, font = '900') {
  g.save(); g.font = `${font} 100px Arial`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'
  g.translate(x, y + h); g.scale(w / g.measureText(text).width, h / 72); g.fillText(text, 0, 0); g.restore()
}
const row = (g, set, text, gap) => { let x = 0; g.beginPath(); for (const c of text) { trace(g, set[c], x); x += Math.max(...set[c][0].map((p) => p[0])) + gap } g.fill('evenodd'); return x - gap }

function manda(g, x, y, w) {
  const k = w / 560, clear = g.shadowColor
  g.save(); g.translate(x, y); g.scale(k, k); g.transform(1, 0, -0.12, 1, 0, 0); g.translate(-280, -72)
  g.fillRect(0, 0, 560, 144); g.shadowColor = 'transparent'
  g.globalCompositeOperation = 'destination-out'; g.translate(18, 15); row(g, WIDE, 'MANDA', 6)
  g.fillRect(0, 76, 258, 38)
  fit(g, 'MOTORSPORT', 268, 77, 256, 17); fit(g, 'PARTS', 268, 97, 124, 17)
  for (let i = 0; i < 4; i++) { g.beginPath(); trace(g, [[[402 + i * 31, 97], [420 + i * 31, 97], [436 + i * 29, 114], [418 + i * 29, 114]]]); g.fill() }
  g.globalCompositeOperation = 'source-over'; fit(g, 'CUSTOM', 8, 82, 242, 26)
  g.restore(); g.shadowColor = clear
}
function sideforce(g, x, y, w) {
  const k = w / 640
  g.save(); g.translate(x, y); g.scale(k, k); g.translate(-308, -48)
  g.save(); g.transform(1, 0, -0.26, 1, 20, 0); row(g, SIDE, 'SIDEFORCE', 6); g.restore()
  // Tyre smoke rolling off the word
  g.beginPath(); g.moveTo(286, -14); g.bezierCurveTo(325, -18, 335, -20, 345, -24); g.bezierCurveTo(360, -42, 385, -48, 408, -43)
  g.bezierCurveTo(408, -68, 455, -92, 484, -66); g.bezierCurveTo(505, -90, 572, -88, 572, -50); g.bezierCurveTo(600, -50, 615, -40, 622, -26)
  g.bezierCurveTo(660, -18, 676, 2, 656, 22); g.bezierCurveTo(652, 2, 620, -12, 560, -20); g.bezierCurveTo(530, -24, 505, -24, 482, -22); g.lineTo(514, -34)
  g.bezierCurveTo(485, -34, 460, -32, 438, -24); g.lineTo(456, -38); g.bezierCurveTo(425, -34, 390, -12, 286, -14); g.closePath(); g.fill()
  let at = -18; g.font = '900 34px Arial'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'
  for (const c of 'MOTORSPORT') { g.fillText(c, at, 142); at += g.measureText(c).width + 13 }
  g.restore()
}

export const PARTNERS = ['MANDA', 'SIDEFORCE', 'MANDA + SIDEFORCE']
export function drawPartner(g, name, W, H) {
  const x = W / 2, y = H / 2
  if (name === 'MANDA') manda(g, x, y, 900)
  else if (name === 'SIDEFORCE') sideforce(g, x, y + 10, 800)
  else { manda(g, x, y - 102, 700); sideforce(g, x - 10, y + 110, 590) }
}
