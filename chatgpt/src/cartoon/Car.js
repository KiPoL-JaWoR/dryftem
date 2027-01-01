// Cars in the same ink and shading as the people. Side view, nose to the right,
// ground at 0, about 430 units long. Body parts are separate shapes.
import { shade, loop } from './Figure.js'
import { TAU } from './Motion.js'
const INK = '#120d1c'
export const KIND = {
  golf: { tail: -184, roof: [[-180, -88], [-164, -124], [-88, -140], [4, -139], [76, -92]], glass: [[[-160, -92, 1], [-148, -120], [-90, -131, 1], [-86, -92, 1]], [[-78, -92, 1], [-82, -132, 1], [-2, -132], [60, -93, 1]]], door: [-82, 58] },
  coupe: { tail: -212, roof: [[-152, -90], [-104, -126], [-40, -137], [14, -136], [82, -91]], glass: [[[-136, -92, 1], [-100, -120], [-58, -129, 1], [-54, -92, 1]], [[-46, -92, 1], [-49, -130, 1], [10, -129], [68, -92, 1]]], door: [-50, 62] },
  compact: { tail: -186, roof: [[-176, -88], [-142, -126], [-70, -137], [12, -136], [80, -91]], glass: [[[-158, -91, 1], [-130, -122], [-62, -129, 1], [-54, -92, 1]], [[-46, -92, 1], [-52, -130, 1], [8, -129], [66, -92, 1]]], door: [-50, 62] },
  touring: { tail: -216, roof: [[-206, -88], [-192, -126], [-120, -139], [14, -138], [82, -91]], glass: [[[-196, -92, 1], [-184, -121], [-126, -131, 1], [-122, -92, 1]], [[-114, -92, 1], [-117, -131, 1], [-48, -132, 1], [-42, -92, 1]], [[-34, -92, 1], [-40, -132, 1], [8, -131], [68, -92, 1]]], door: [-118, -38, 64], rails: 1 },
  sedan: { tail: -216, roof: [[-150, -90], [-108, -128], [-46, -138], [14, -137], [82, -91]], glass: [[[-134, -92, 1], [-104, -122], [-48, -131, 1], [-42, -92, 1]], [[-34, -92, 1], [-40, -131, 1], [10, -130], [68, -92, 1]]], door: [-112, -38, 64] },
}
export function car(g, { kind = 'coupe', color = '#b3202c', text = '', police = false, lights = false, spin = 0, wing = false, wheel = '#aeb7c4' } = {}) {
  const k = KIND[kind], T = k.tail, fill = (p, f, ink = 0) => { if (ink) { g.strokeStyle = INK; g.lineWidth = ink * 2; g.lineJoin = 'round'; g.stroke(p) } g.fillStyle = f; g.fill(p) }
  const fade = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q }
  const line = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(loop(pts, false)) }
  g.save()
  const s = g.createRadialGradient(0, 0, 10, 0, 0, 235); s.addColorStop(0, 'rgba(2,2,12,.8)'); s.addColorStop(0.75, 'rgba(2,2,12,.55)'); s.addColorStop(1, 'rgba(2,2,12,0)')
  g.save(); g.scale(1, 0.09); g.fillStyle = s; g.fillRect(-250, -250, 500, 500); g.restore()
  if (wing) { fill(loop([[T + 8, -92, 1], [T + 20, -92, 1], [T + 14, -114, 1], [T + 4, -114, 1]]), '#15151d', 1.4); fill(loop([[T - 14, -121], [T + 44, -115], [T + 42, -110], [T - 14, -114]]), shade(color, -0.2), 1.6) }
  // Cabin
  const top = loop([...k.roof, [84, -84, 1], [T + 10, -84, 1]])
  fill(top, fade(-140, -86, shade(color, 0.3), color, shade(color, -0.2)), 2.2)
  if (k.rails) { line([[-178, -139], [-90, -146], [2, -143]], INK, 5); line([[-178, -140], [-90, -147], [2, -144]], '#6f7788', 1.4) }
  for (const p of k.glass) {
    const w = loop(p); fill(w, fade(-132, -90, '#22384f', '#4d6f86', '#1a2636'), 1.4)
    g.save(); g.clip(w); g.globalAlpha = 0.32; const x = p[0][0]; fill(loop([[x + 22, -90, 1], [x + 52, -134, 1], [x + 68, -134, 1], [x + 38, -90, 1]]), '#dff3ff'); g.globalAlpha = 0.8; fill(loop([[x + 48, -90], [x + 50, -106], [x + 62, -110], [x + 68, -92]]), '#121a27'); g.restore()
  }
  // Lower body in one line, wheel arches cut in
  const body = new Path2D(`M${T + 4} -30 C${T - 4} -44 ${T - 3} -70 ${T + 5} -86 C${T + 60} -95 60 -96 84 -92 C130 -91 178 -86 200 -74 C213 -64 215 -44 212 -30 Q210 -19 196 -18 L176 -18 A41 41 0 0 0 94 -18 L-94 -16 A41 41 0 0 0 -176 -18 L${Math.max(T + 14, -196)} -20 Q${T + 5} -21 ${T + 4} -30Z`)
  fill(body, fade(-96, -14, shade(color, 0.42), shade(color, 0.05), color, shade(color, -0.45), shade(color, -0.62)), 2.4)
  g.save(); g.clip(body)
  g.globalAlpha = 0.5; line([[T, -79], [0, -86], [205, -74]], shade(color, 0.6), 2.2); g.globalAlpha = 0.28
  fill(loop([[T - 10, -56], [-60, -61], [90, -58], [230, -52], [230, -46], [80, -49], [-60, -52], [T - 10, -48]]), '#fff'); g.globalAlpha = 1
  if (police) { g.fillStyle = '#1556b8'; g.fillRect(-300, -66, 600, 24); g.fillStyle = '#dcf23c'; g.fillRect(-300, -69, 600, 3.6); g.fillStyle = '#f4f6fb'; g.font = 'italic 900 21px Arial'; g.textAlign = 'center' }
  g.fillStyle = '#17151d'; g.fillRect(-300, -39, 600, 5); g.fillRect(-300, -24, 600, 14)
  g.restore()
  for (const x of k.door) line([[x, -90], [x - 2, -56], [x - 8, -22]], 'rgba(8,4,16,.75)', 1.7)
  for (const x of k.door.slice(0, -1)) { fill(loop([[x + 10, -74], [x + 32, -75], [x + 32, -69], [x + 10, -69]]), shade(color, -0.3), 0.9) }
  line([[98, -89], [150, -85], [197, -73]], 'rgba(8,4,16,.55)', 1.5)
  // Lamps, kidneys at the edge, bumpers, mirror
  fill(loop([[T - 1, -78, 1], [T + 32, -80, 1], [T + 32, -59, 1], [T - 2, -58, 1]]), fade(-80, -58, '#ff6a4a', '#b3121c'), 1.3); g.fillStyle = '#ffb04a'; g.fillRect(T + 21, -78, 9, 18)
  fill(loop([[183, -74], [203, -69], [210, -56], [186, -58]]), lights ? '#fff6d8' : '#c9d6e2', 1.3)
  fill(loop([[T - 9, -46], [T + 40, -45], [T + 38, -30], [T - 5, -25]]), shade(color, -0.24), 1.6); fill(loop([[176, -46], [216, -45], [218, -28], [178, -26]]), shade(color, -0.12), 1.6)
  fill(loop([[60, -96], [78, -97], [80, -85], [62, -84]]), shade(color, 0.05), 1.4)
  for (const x of [-135, 135]) {
    g.save(); g.translate(x, -31)
    g.fillStyle = '#08070d'; g.beginPath(); g.arc(0, 4, 39, Math.PI, 0); g.fill()
    g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.fill(); g.fillStyle = '#26242c'; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); g.strokeStyle = '#47434f'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 26.5, 3.4, 5.4); g.stroke()
    const q = g.createLinearGradient(-20, -20, 20, 20); q.addColorStop(0, '#f1f5fb'); q.addColorStop(1, shade(wheel, -0.35)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.fillStyle = '#15131b'; g.beginPath(); g.arc(0, 0, 18.6, 0, TAU); g.fill()
    g.rotate(spin); g.strokeStyle = wheel; g.lineWidth = 3.6; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.beginPath(); g.moveTo(0, -3); g.lineTo(-4, -19); g.moveTo(0, -3); g.lineTo(4, -19); g.stroke() }
    g.fillStyle = shade(wheel, 0.2); g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.restore()
  }
  if (police) { fill(loop([[-44, -146, 1], [14, -146, 1], [10, -137, 1], [-40, -137, 1]]), '#2a2f3c', 1.2); fill(loop([[-42, -154], [-17, -154], [-17, -145], [-42, -145]]), '#2f7bff', 1.2); fill(loop([[-13, -154], [12, -154], [12, -145], [-13, -145]]), '#f23546', 1.2) }
  g.restore()
}
// Words go on last, so that a mirrored car can still be read.
export function lettering(g, word, x, y, size, color = '#fff') { g.fillStyle = color; g.font = `italic 900 ${size}px Arial`; g.textAlign = 'center'; g.fillText(word, x, y) }
