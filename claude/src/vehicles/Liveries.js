import * as T from '../../three.js'
import { mix } from './Sculpt.js'
import { art, prints } from '../../team.js?v=t1'

// Equipment and vinyl of the team cars and the patrol car, laid on the
// remastered body: every print follows the panel underneath it.
const { abs, sign, PI, sin, cos } = Math
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n)

// Vinyl takes light and shade like the paint around it.
const lit = new Map()
function vinyl(print) {
  if (!lit.has(print)) {
    lit.set(print, new T.MeshStandardMaterial({ map: print.map, roughness: 0.55, metalness: 0, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
  }
  return lit.get(print)
}
function wrap(S, print, nu, nv, f) {
  const us = steps(nu), vs = steps(nv), o = S.patch(vinyl(print), 0, 0, f, { us, vs }), uv = []
  for (const u of us) for (const v of vs) uv.push(u, 1 - v)
  o.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return o
}
const SKIN = 0.0009

export function teamKit({ S, B, Z, K, O, total, toN, sideP, wsP, hood, model, spec, cut, sCut, std, mats: M }) {
  const violet = model.team === 1, f = spec.front, z = f - 0.086
  const bar = std(violet ? 0xb23fc9 : 0x191b22, 0.35, 0.24), hose = std(violet ? 0x125ae9 : 0x1c1e27, 0.05, 0.42)
  const alloy = std(0x9da4ab, 0.8, 0.52), fin = std(0x59626b, 0.75, 0.5), clamp = M.chrome
  // Edge of the wings where the bumper used to be, and the tray above the cooler
  S.both(M.paint, 60, 2, (u, v) => { const q = B(mix(0, sCut, u), cut, -0.016 * v); return [q[0], q[1] - 0.002 * v, q[2]] })
  S.both(M.under, 40, 4, (u, v) => { const q = B(mix(0, sCut, u), cut, -0.014); return [mix(q[0], q[0] * 0.72, v), q[1] - 0.004, mix(q[2], -1.74, v)] })
  // Radiator with its cowl, rails, crash beam
  S.block(M.under, 0, 0.35, f + 0.3, 1.24, 0.37, 0.05, 0.01)
  for (let i = 0; i < 38; i++) S.block(fin, -0.37 + i * 0.02, 0.37, f + 0.268, 0.004, 0.27, 0.014, 0.001)
  S.block(M.trim, 0, 0.52, f + 0.262, 0.86, 0.03, 0.05, 0.008); S.block(M.trim, 0, 0.22, f + 0.262, 0.86, 0.03, 0.05, 0.008)
  for (const s of [-1, 1]) S.block(M.gloss, s * 0.52, 0.435, f + 0.2, 0.075, 0.1, 0.36, 0.012)
  S.block(alloy, 0, 0.5, f + 0.05, 1.12, 0.045, 0.05, 0.01)
  // Intercooler: tube-and-fin core between cast end tanks
  S.block(M.under, 0, 0.345, f + 0.086, 0.86, 0.27, 0.075, 0.006)
  for (let j = 0; j < 12; j++) S.block(alloy, 0, 0.222 + j * 0.0224, f + 0.082, 0.868, 0.0058, 0.094, 0.0025)
  for (let j = 0; j < 11; j++) {
    // Corrugated fins read as a fine zigzag between the tubes
    const y = 0.2332 + j * 0.0224, n = 124, p = [], q = [], idx = []
    for (let k = 0; k <= n; k++) {
      const x = -0.428 + (k / n) * 0.856, h = (k % 2 ? 1 : -1) * 0.0078
      p.push(x, y + h - 0.0014, f + 0.0385, x, y + h + 0.0014, f + 0.0385); q.push(0, 0, -1, 0, 0, -1)
      if (k) { const a = k * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a) }
    }
    S.raw(fin, p, q, idx)
  }
  for (const s of [-1, 1]) {
    S.block(alloy, s * 0.462, 0.345, f + 0.084, 0.07, 0.292, 0.112, 0.024)
    // Charge pipe: silicone elbow, clamps, polished tube into the bay
    S.tube(hose, [[s * 0.485, 0.262, f + 0.09], [s * 0.55, 0.258, f + 0.09], [s * 0.603, 0.275, f + 0.092]], 0.042, { n: 20, sides: 20 })
    S.tube(alloy, [[s * 0.596, 0.272, f + 0.092], [s * 0.64, 0.31, f + 0.1], [s * 0.647, 0.39, f + 0.13], [s * 0.6, 0.47, f + 0.24]], 0.036, { n: 34, sides: 20 })
    for (const [x, y] of [[0.505, 0.261], [0.592, 0.27]]) S.place(clamp, new T.TorusGeometry(0.0425, 0.0034, 6, 32), [s * x, y, f + 0.091], [s, 0.15, 0])
    // Front frame of bent tube, tied back to the rails
    S.rod(bar, [s * 0.433, 0.17, z], [s * 0.55, 0.532, z], 0.0165, 0.0165, 16)
    S.rod(bar, [s * 0.52, 0.44, z], [s * 0.52, 0.44, f + 0.06], 0.0165, 0.0165, 16)
    S.rod(bar, [s * 0.79, 0.44, z + 0.004], [s * 0.6, 0.46, f + 0.33], 0.0155, 0.0155, 16)
    S.block(bar, s * 0.52, 0.44, f + 0.012, 0.09, 0.11, 0.008, 0.003)
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.place(clamp, new T.CylinderGeometry(0.0062, 0.0062, 0.008, 6).rotateX(PI / 2), [s * 0.52 + a * 0.033, 0.44 + b * 0.042, f + 0.005], [0, 0, -1])
  }
  S.tube(bar, [[0, 0.533, z], [0.45, 0.533, z], [0.74, 0.533, z + 0.002], [0.8, 0.528, z + 0.004], [0.822, 0.505, z + 0.006], [0.79, 0.35, z + 0.004], [0.752, 0.2, z + 0.002], [0.735, 0.176, z], [0.69, 0.168, z], [0.4, 0.167, z], [0, 0.167, z]], 0.0205, { n: 120, sides: 16, mirror: true })
  // Tow strap
  S.tube(std(0xb5121c, 0, 0.75), [[0.3, 0.505, f + 0.03], [0.3, 0.5, f - 0.03], [0.3, 0.43, f - 0.05], [0.3, 0.405, f - 0.035], [0.3, 0.42, f - 0.015], [0.3, 0.48, f + 0.02]], 0.009, { n: 40, sides: 8 })

  // Bonnet louvres and quick-release pins
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) S.strip(M.gloss, 14, (t, off) => { const q = hood(O.byZ(-1.76 + j * 0.05), s * mix(0.27, 0.53, t)); return [q[0], q[1] + off, q[2]] }, 0.03, { lift: 0.002, dome: 0.011 })
    const q = hood(O.byZ(-1.93), s * 0.62)
    S.place(clamp, new T.CylinderGeometry(0.021, 0.022, 0.004, 28).rotateX(PI / 2), [q[0], q[1] + 0.002, q[2]], [0, 1, -0.1]); S.rod(clamp, [q[0] - 0.02, q[1] + 0.008, q[2]], [q[0] + 0.02, q[1] + 0.008, q[2]], 0.003)
  }

  // Vinyl
  const on = (a, y, off = SKIN) => Z(a, toN(a, y), off)
  const back = (x, n, off) => { const q = B(total - abs(x), n, off); return [q[0] * (sign(x) || 1), q[1], q[2]] }
  wrap(S, prints.tail(), 24, 6, (u, v) => back((u - 0.5) * 0.66, mix(0.775, 0.67, v), 0.0016))
  wrap(S, prints.sun(), 44, 6, (u, v) => { const k = 0.985 - 1.97 * u, q = K(abs(k) * wsP, 0.94 - 0.18 * v, 0.001); return [q[0] * (sign(k) || 1), q[1], q[2]] })
  for (const s of [-1, 1]) {
    const side = (q) => [s * q[0], q[1], q[2]]
    wrap(S, prints.door(s), 80, 48, (u, v) => side(on(0.016 + s * (0.5 - u) * 1.84, 0.862 - v * 0.652)))
    wrap(S, prints.spear(), 60, 14, (u, v) => side(on(0.93 + u * 1.06, 0.885 - v * 0.132)))
    wrap(S, prints.star(), 24, 10, (u, v) => side(Z(-1.52 + u * 0.4, mix(0.885, 0.775, v), SKIN)))
    wrap(S, prints.quarter(), 14, 12, (u, v) => { const t = 0.56 - 0.42 * v, a = 0.725 + s * (0.5 - u) * 0.3; return side(K(sideP(a, t), t, 0.002)) })
    wrap(S, prints.flash(), 26, 26, (u, v) => { const q = hood(O.byZ(-1.865 + v * 0.712), s * (0.575 + 0.3 * u)); return [q[0], q[1] + 0.0013, q[2]] })
  }
}

const word = (g, text, x, y, px, room, fill, font = '900') => { g.fillStyle = fill; g.font = `${font} ${px}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y, room) }
const lettering = (key, w, h, paint) => art(key, w, h, paint)
// Door panels of the patrol car: white, with a crest of our own.
const DOORS = [-0.735, 1.0]
const doorPrint = (s) => art('patrolDoors' + s, 2048, 860, (g) => {
  const [a, b] = DOORS, W = 2048, H = 860, px = (z) => ((s > 0 ? b - z : z - a) / (b - a)) * W, x = px(-0.2)
  g.fillStyle = '#f1f3f5'; g.fillRect(0, 0, W, H)
  // Crest: a track seen from above on a shield
  g.save(); g.translate(x - 250, 300); g.beginPath(); g.moveTo(-105, -120); g.lineTo(105, -120); g.lineTo(105, 20); g.quadraticCurveTo(95, 105, 0, 150); g.quadraticCurveTo(-95, 105, -105, 20); g.closePath()
  g.fillStyle = '#12213f'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#c69a3c'; g.stroke()
  word(g, 'ASPAL', 0, -76, 44, 170, '#f3d58a'); g.lineWidth = 17; g.strokeStyle = '#f1f3f5'; g.beginPath(); g.ellipse(-26, 28, 34, 50, 0.5, 0, PI * 2); g.ellipse(34, 20, 26, 40, 0.5, 0, PI * 2); g.stroke(); g.restore()
  word(g, 'Bokiem, ale', x + 95, 255, 62, 420, '#4b5058', 'italic bold'); word(g, 'zgodnie z prawem', x + 95, 325, 62, 440, '#4b5058', 'italic bold')
  word(g, 'POLICE', x, 545, 158, 760, '#8d6f2b'); word(g, '80128', x, 695, 130, 460, '#15171b')
})

export function policeKit({ S, B, Z, O, total, toN, belt, top, hood, roofY, beacons, std, mats: M }) {
  for (const s of [-1, 1]) {
    const o = wrap(S, doorPrint(s), 90, 60, (u, v) => {
      const [a, b] = DOORS, t = s > 0 ? 1 - u : u, n = mix(0.93, 0.2, v), z = mix(a + 0.02 * sin(((n - 0.2) / 0.73) * PI / 2), b + 0.13 * sin(((n - 0.2) / 0.73) * PI / 2), t), q = Z(z, n, SKIN)
      return [s * q[0], q[1], q[2]]
    })
    o.material.roughness = 0.3
  }
  // White carries on over the sill of the windows
  S.both(top, 40, 3, (u, v) => { const q = belt(mix(O.byZ(DOORS[0] + 0.02), O.byZ(DOORS[1] + 0.13), u), v); return [q[0] + 0.0012, q[1] + 0.0012, q[2]] })
  wrap(S, lettering('patrolRoof', 768, 320, (g) => word(g, '128', 384, 172, 330, 740, '#15171b')), 30, 14, (u, v) => { const x = (u - 0.5) * 0.74, z = mix(0.5, 0.86, v); return [x, roofY(abs(x) / 0.6, z) + 0.003, z] })
  for (const [key, text, x0, w] of [['patrolBootL', '80128', -0.5, 0.3], ['patrolBootR', '98', 0.58, 0.14]]) wrap(S, lettering(key, 384, 96, (g) => word(g, text, 192, 52, 96, 370, '#c69a3c')), 16, 4, (u, v) => { const x = x0 + (u - 0.5) * w, q = B(total - abs(x), mix(0.455, 0.385, v), 0.0016); return [q[0] * (sign(x) || 1), q[1], q[2]] })
  // Shut lines lost under the white vinyl
  for (const [z, lean] of [[0.335, 0], [0.99, 0.13], [-0.735, 0.02]]) S.strip(M.gap, 26, (t, off) => Z(z + lean * sin((t * PI) / 2), mix(0.2, 0.93, t), off + 0.0022), 0.006, { mirror: true })
  // Searchlight by the driver's pillar
  { const q = Z(-0.66, 0.93, 0.05); S.rod(M.gloss, [-q[0] + 0.05, q[1] + 0.02, q[2] - 0.06], [-q[0] - 0.01, q[1] + 0.13, q[2] - 0.1], 0.009)
    S.place(M.gloss, new T.SphereGeometry(0.068, 24, 16).scale(1, 1, 0.85), [-q[0] - 0.02, q[1] + 0.16, q[2] - 0.11], [0, 0, -1]); S.place(M.head, new T.CircleGeometry(0.056, 28), [-q[0] - 0.02, q[1] + 0.16, q[2] - 0.171], [0, 0, -1]) }

  // Light bar: extruded base on two feet, a lens each side with LED heads inside
  const z = 0.2, y = roofY(0, z) + 0.05, clear = (c) => { const m = new T.MeshPhysicalMaterial({ color: c, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.04 }); m.userData.window = true; return m }
  const half = 0.58, r = beacons?.r || M.head, b = beacons?.b || M.head
  S.block(M.gloss, 0, y - 0.006, z, 2 * half, 0.026, 0.2, 0.011); S.block(M.trim, 0, y + 0.074, z, 2 * half - 0.1, 0.008, 0.13, 0.004)
  S.block(M.gloss, 0, y + 0.032, z, 0.2, 0.074, 0.19, 0.012)
  for (let i = 0; i < 6; i++) S.block(M.trim, 0, y + 0.012 + i * 0.0095, z - 0.0965, 0.16, 0.0032, 0.004, 0.001)
  for (const s of [-1, 1]) {
    S.block(M.trim, s * 0.5, (roofY(0.8, z) + y) / 2 - 0.012, z, 0.07, y - roofY(0.8, z) + 0.02, 0.13, 0.012)
    const lamp = s > 0 ? r : b
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = s * (0.175 + i * 0.118)
      S.block(M.bowl, x, y + 0.036, z + e * 0.06, 0.106, 0.05, 0.012, 0.004); S.block(lamp, x, y + 0.036, z + e * 0.069, 0.092, 0.038, 0.012, 0.005)
      for (let k = -1; k <= 1; k++) S.place(M.chrome, new T.TorusGeometry(0.012, 0.0018, 6, 18), [x + k * 0.03, y + 0.036, z + e * 0.0765], [0, 0, e])
    }
    S.block(lamp, s * 0.522, y + 0.036, z, 0.022, 0.038, 0.1, 0.006)
    // Lens with rounded outer end
    S.patch(clear(s > 0 ? 0xff5a5a : 0x5a9cff), 30, 20, (u, v) => {
      const a = v * PI * 2, c = cos(a), d = sin(a), k = 1 / (abs(c) ** 5 + abs(d) ** 5) ** 0.2, e = (1 - Math.max(0, (u - 0.8) / 0.2) ** 3) ** 0.4
      return [s * mix(0.102, half, u), y + 0.036 + 0.034 * d * k * (0.55 + 0.45 * e), z + 0.094 * c * k * Math.max(0.02, e)]
    }, { core: [0, y + 0.036] })
  }
  // Aerials for the radio
  for (const [x, l] of [[-0.2, 0.42], [0.24, 0.3]]) { const h = roofY(abs(x) / 0.6, 0.72); S.block(M.trim, x, h + 0.006, 0.72, 0.035, 0.018, 0.035, 0.008); S.rod(M.trim, [x, h + 0.01, 0.72], [x, h + l, 0.8], 0.0045, 0.0018) }
}

// Drift taxi: chequered belt, track wing with its lamp, light under the sills.
const chequer = () => art('taxiBelt', 2048, 64, (g) => { g.fillStyle = '#101114'; const q = 21.33; for (let i = 0; i < 96; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(i * q, j * q, q + 0.5, q + 0.5) })
const taxiSign = (key) => art(key, 768, 320, (g) => {
  word(g, 'DRIFT', 300, 70, 104, 400, '#101114', 'italic 900'); word(g, 'TAXI', 400, 205, 215, 620, '#101114', 'italic 900')
  for (const y of [130, 160, 190]) { g.fillStyle = '#101114'; g.fillRect(8, y, 60 + (190 - y), 13) }
})
const haze = () => art('taxiGlow', 256, 512, (g) => {
  for (const [x, y, c] of [[78, 150, '60,90,255'], [78, 256, '150,50,255'], [78, 362, '210,40,230'], [178, 150, '60,90,255'], [178, 256, '150,50,255'], [178, 362, '210,40,230']]) {
    const f = g.createRadialGradient(x, y, 0, x, y, 76); f.addColorStop(0, `rgba(${c},.8)`); f.addColorStop(0.5, `rgba(${c},.3)`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(0, 0, 256, 512)
  }
})

export function taxiKit({ S, B, Z, O, total, toN, hood, rear, std, lamps, mats: M }) {
  const top = 0.9, low = 0.815
  for (const s of [-1, 1]) {
    wrap(S, chequer(), 150, 6, (u, v) => { const z = mix(-1.95, 2.18, s > 0 ? 1 - u : u), q = Z(z, mix(top, low, v), SKIN); return [s * q[0], q[1], q[2]] })
    wrap(S, taxiSign('taxiDoor'), 40, 20, (u, v) => { const q = Z(-0.18 + (s > 0 ? 0.5 - u : u - 0.5) * 0.66, toN(-0.18, mix(0.73, 0.455, v)), SKIN); return [s * q[0], q[1], q[2]] })
  }
  wrap(S, chequer(), 90, 6, (u, v) => { const x = (u - 0.5) * 2 * 0.86, q = B(total - abs(x), mix(top, low, v), 0.0016); return [q[0] * (sign(x) || 1), q[1], q[2]] })
  wrap(S, taxiSign('taxiHood'), 40, 20, (u, v) => { const q = hood(O.byZ(mix(-1.3, -1.62, v)), 0.5 * (0.5 - u) * 1.5); return [q[0], q[1] + 0.0026, q[2]] })
  // Wing on two uprights, with the red lamp along its edge
  const z = rear - 0.08, y = 1.175
  const section = (t) => { const a = t * PI * 2; return [0.13 * cos(a), 0.014 * sin(a) + 0.022 * cos(a)] }
  S.patch(M.gloss, 40, 24, (u, v) => { const [c, d] = section(v); return [mix(-0.8, 0.8, u), y + d, z + c] }, { core: [0, y] })
  for (const s of [-1, 1]) {
    S.block(M.gloss, s * 0.81, y + 0.005, z, 0.014, 0.15, 0.3, 0.006)
    S.block(M.trim, s * 0.5, (y + 0.95) / 2, z - 0.01, 0.016, y - 0.95, 0.09, 0.005); S.block(M.trim, s * 0.5, 0.955, z - 0.01, 0.05, 0.012, 0.13, 0.004)
  }
  S.block(lamps?.red ?? M.amber, 0, y + 0.02, z + 0.136, 1.56, 0.014, 0.012, 0.004)
  // Coloured light on the ground
  const glow = new T.Mesh(new T.PlaneGeometry(2.6, 4.9).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: haze().map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5, toneMapped: false }))
  glow.position.y = 0.012; S.route(M.lens).add(glow)
}
