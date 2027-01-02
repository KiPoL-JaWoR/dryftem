import * as T from '../../three.js'
import { curve, mix, clamp, ring } from './Sculpt.js'

// Proportions and lamps of each car. z runs from nose (-) to tail (+), n is the
// height up a panel: metres below .6, then scaled so that .93 is its top edge.
const { abs, sin, cos, PI, sign } = Math
const at = (B) => (s, n, off) => { const q = B(abs(s), n, off); return [q[0] * (s < 0 ? -1 : 1), q[1], q[2]] }
const facing = (B, s, n) => { const a = B(s, n, 0), b = B(s, n, 0.02); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]] }
const flipX = (v, k) => [v[0] * k, v[1], v[2]]

// Walls and back of a lamp recess, on both sides of the car.
function well(S, B, [a, b, c, d], depth, wallM, backM) {
  S.both(backM, 14, 6, (u, v) => B(mix(a, b, u), mix(c, d, v), -depth), { core: [0, 0.6] })
  for (const [n, f] of [[c, true], [d, false]]) S.both(wallM, 14, 3, (u, v) => B(mix(a, b, u), n, -depth * v))
  for (const s of [a, b]) S.both(wallM, 6, 3, (u, v) => B(s, mix(c, d, u), -depth * v))
}
// Parabolic reflector with bezel, bulb shield and a small lit element.
function reflector(S, B, s, n, r, depth, M, { lit = M.head, ringed = M.bowl } = {}) {
  for (const k of [1, -1]) {
    const p = flipX(B(s, n, -depth), k), dir = flipX(facing(B, s, n), k), put = (m, g, z = 0) => { g.translate(0, 0, z); S.place(m, g, p, dir) }
    const cup = [...Array(9).keys()].map((i) => new T.Vector2(0.012 + (r - 0.012) * (i / 8), 0.052 * (i / 8) ** 2 * 1.0))
    put(M.chrome, new T.LatheGeometry(cup, 40).rotateX(PI / 2))
    put(ringed, new T.TorusGeometry(r, 0.003, 8, 44), 0.052)
    put(M.chrome, new T.TorusGeometry(r * 0.5, 0.0035, 6, 32), 0.03)
    put(lit, new T.SphereGeometry(r * 0.36, 20, 10, 0, PI * 2, 0, PI / 2).rotateX(PI / 2), 0.012)
    put(M.bowl, new T.CylinderGeometry(r * 0.4, r * 0.44, 0.016, 28, 1, true).rotateX(PI / 2), 0.016)
  }
}
// Ribbed coloured lens with a pillow edge.
const jewelled = (S, B, m, a, b, c, d, { ribs = 0, off = 0.001, lift = 0.006, nu = 30 } = {}) =>
  S.both(m, ribs ? ribs * 4 : nu, 8, (u, v) => {
    const e = (1 - (2 * clamp(u) - 1) ** 10) * (1 - (2 * clamp(v) - 1) ** 6)
    return B(mix(a, b, u), mix(c, d, v), off + lift * e + (ribs ? 0.0012 * abs(sin(u * ribs * PI)) : 0))
  })
const frame = (S, B, m, a, b, c, d, w = 0.008) => {
  for (const n of [c, d]) S.strip(m, 24, (t, off) => B(mix(a, b, t), n, off), w, { mirror: true, lift: 0.002 })
  for (const s of [a, b]) S.strip(m, 8, (t, off) => B(s, mix(c, d, t), off), w, { mirror: true, lift: 0.002 })
}
function kidney(S, B, M, s0, n0, w, h, { slats = 9, rim = M.chrome, shape = 5 } = {}) {
  const on = (a, b, off) => B(s0 + a * w, n0 + b * h, off)
  S.plate(M.under, on, { n: shape, off: 0.002, mirror: true })
  for (const k of [1, -1]) S.tube(rim, ring(shape, (a, b) => flipX(on(a, b, 0.006), k), 40), 0.0062, { closed: true, n: 80, sides: 8 })
  for (let i = 0; i < slats; i++) {
    const a = ((i + 0.5) / slats) * 2 - 1, r = 0.92 * (1 - abs(a) ** shape) ** (1 / shape)
    S.strip(M.bowl, 6, (t, off) => on(a * 0.95, mix(-r, r, t), off), 0.0055, { lift: 0.004, dome: 0.006, mirror: true })
  }
}
function fogs(S, B, M, [a, b, c, d]) {
  well(S, B, [a, b, c, d], 0.055, M.trim, M.under)
  reflector(S, B, (a + b) / 2, (c + d) / 2, 0.04, 0.052, M, { lit: M.ice, ringed: M.trim })
  S.both(M.lens, 8, 4, (u, v) => B(mix(a, b, u), mix(c, d, v), -0.002))
}

// ── BMW E36 ──
const e36Front = {
  holes: [[0.285, 0.695, 0.56, 0.895], [0.712, 0.88, 0.56, 0.895], [0.5, 0.64, 0.262, 0.36]],
  build({ S, B, model, mats: M }) {
    const [lamp, turn, fog] = this.holes
    well(S, B, lamp, 0.072, M.trim, M.under)
    for (const s of [0.388, 0.59]) reflector(S, B, s, 0.728, 0.06, 0.066, M)
    S.both(M.lens, 24, 8, (u, v) => B(mix(lamp[0], lamp[1], u), mix(lamp[2], lamp[3], v), 0.0015))
    frame(S, B, M.gap, ...lamp, 0.007)
    jewelled(S, B, M.amber, turn[0], turn[1], turn[2], turn[3], { ribs: 16, lift: 0.004 })
    frame(S, B, M.gap, ...turn, 0.006)
    kidney(S, B, M, 0.118, 0.735, 0.092, 0.118, { rim: model.chameleon ? M.gloss : M.chrome })
    // Lip where the bonnet meets the lamps
    const on = at(B)
    S.strip(M.gap, 60, (t, off) => on(mix(-0.88, 0.88, t), 0.908, off), 0.006)
    fogs(S, B, M, fog)
  },
}
const e36Tail = (inner) => ({
  holes: [],
  build({ S, B, mats: M, rear }) {
    const [a, m, b, c, k, d] = inner
    // Red below, amber and clear above, black surround
    S.both(M.gloss, 30, 4, (u, v) => B(mix(a - 0.012, b + 0.012, u), mix(c - 0.014, d + 0.014, v), 0.0025))
    jewelled(S, B, M.red, a, m + 0.03, c, k, { ribs: 14, off: 0.003, lift: 0.009 })
    jewelled(S, B, M.ruby, m + 0.034, b, c, k, { ribs: 9, off: 0.003, lift: 0.009 })
    jewelled(S, B, M.back, a, a + (m - a) * 0.62, k + 0.006, d, { ribs: 8, off: 0.003, lift: 0.009 })
    jewelled(S, B, M.amber, a + (m - a) * 0.62 + 0.004, b, k + 0.006, d, { ribs: 14, off: 0.003, lift: 0.009 })
    // Fog reflectors in the bumper
    jewelled(S, B, M.ruby, 0.52, 0.66, 0.285, 0.315, { off: 0.002, lift: 0.005 })
  },
})
const e36 = {
  W: 0.862, front: -2.119, Lf: 0.64, Lr: 0.5, nf: 4, nr: 4.4,
  shoulder: curve([[-2.12, 0.708], [-1.95, 0.742], [-1.6, 0.802], [-1.2, 0.853], [-0.8, 0.891], [0, 0.915], [1, 0.932], [1.6, 0.937], [2.08, 0.932], [2.42, 0.93]]),
  F: curve([[0.17, -0.12], [0.2, -0.05], [0.235, -0.012], [0.29, 0], [0.46, 0], [0.5, -0.005], [0.522, -0.022], [0.535, -0.05], [0.56, -0.058], [0.75, -0.064], [0.895, -0.08], [0.912, -0.088], [0.93, -0.112]]),
  R: curve([[0.17, -0.1], [0.235, -0.036], [0.28, -0.006], [0.32, 0], [0.47, 0], [0.505, -0.006], [0.522, -0.022], [0.535, -0.052], [0.6, -0.055], [0.78, -0.06], [0.88, -0.08], [0.93, -0.12]]),
  side: curve([[0.17, -0.07], [0.215, -0.036], [0.26, -0.02], [0.42, -0.003], [0.55, 0.003], [0.7, 0.001], [0.764, -0.003], [0.784, -0.012], [0.86, -0.02], [0.9, -0.031], [0.918, -0.044], [0.93, -0.066]]),
  low: curve([[-2.12, 0.186], [-1.7, 0.18], [-0.9, 0.172], [0.9, 0.172], [1.8, 0.2], [2.08, 0.236], [2.42, 0.236]]),
  flare: 0.013, cowl: -0.66,
  crown: curve([[-2.01, 0], [-1.85, 0.015], [-1.2, 0.036], [-0.66, 0.044]]),
  crease: [0.34, 0.74], bulge: 0.011, shut: 0.9,
  bumperLine: 0.53, bumperTrim: 0.462, stripPaint: false,
  strips: [[-0.935, -0.8], [-0.785, 0.44], [0.465, 0.975]],
  intakes: [[0, 0.44, 0.24, 0.36]],
  pipes: [-0.55, -0.462], pipe: 0.037,
  lampFront: e36Front, plate: 0.705, badge: -0.025, rim: 'twin',
}
const spoiler = (m) => ({ S, B, K, G, rear, mats, model }) => {
  // Ducktail on the tailgate edge
  const on = at(B)
  S.strip(m === 'paint' ? mats.paint : mats.trim, 50, (t, off) => on(mix(-0.72, 0.72, t), 0.925, off), 0.07, { lift: 0.006, dome: 0.024 })
}
const compact36 = {
  ...e36,
  doors: [[-0.735, 0.02], [0.47, 0.0]], handles: [0.31], gateSide: 0.8,
  lampRear: e36Tail([0.4, 0.66, 0.86, 0.665, 0.76, 0.86]),
  green: {
    w0: 0.79, w1: 0.612, bow: 0.02, a0: -1.0, a1: -0.15, b0: 1.93, b1: 1.32, back: 0.02, lf: [0.5, 0.34], lr: [0.36, 0.26], nf: 2.6, nr: 3.4,
    y: curve([[-0.2, 1.312], [0.3, 1.333], [0.8, 1.333], [1.32, 1.308]]), crown: 0.06, screen: 0.885, tail: 0.9, rwBase: 0.13, door: 0.985, post: 0,
    panes: [[null, () => 0.435], [() => 0.5, (t) => mix(1.5, 1.02, t ** 1.25)]], sticker: 0.7,
  },
}
const rails = ({ S, roofY, G, mats }) => {
  for (const s of [1, -1]) {
    const x = s * 0.545, y = (z) => roofY(0.9, z) + 0.052
    S.tube(mats.trim, [[x, roofY(0.9, 0.02) - 0.004, -0.02], [x, y(0.1), 0.1], [x, y(0.6), 0.6], [x, y(1.2), 1.2], [x, y(1.72), 1.72], [x, roofY(0.9, 1.84) - 0.006, 1.85]], 0.013, { n: 48, sides: 10 })
    for (const z of [0.6, 1.2]) S.block(mats.trim, x, roofY(0.9, z) + 0.02, z, 0.024, 0.05, 0.07, 0.01)
  }
}
const touring36 = {
  ...e36, strips: [[-0.935, -0.8], [-0.785, 0.09], [0.115, 0.975], [1.76, 1.95]],
  doors: [[-0.735, 0.02], [0.13, 0], [1.13, -0.13]], handles: [-0.03, 0.8], gateSide: 0.8, rim: 'star',
  lampRear: e36Tail([0.44, 0.66, 0.88, 0.665, 0.76, 0.86]), extra: rails,
  green: {
    ...compact36.green, b0: 2.3, b1: 2.02, lr: [0.3, 0.24], nr: 4, rwBase: 0.1, sticker: 0.62, y: curve([[-0.2, 1.312], [0.3, 1.338], [1.2, 1.348], [2.02, 1.318]]),
    panes: [[null, () => 0.09], [() => 0.165, (t) => mix(1.08, 1.03, t)], [(t) => mix(1.16, 1.1, t), (t) => mix(1.95, 1.7, t ** 1.4)]],
  },
}

// ── BMW E46 ──
const e46Body = {
  ...e36,
  W: 0.872, front: -2.154, Lf: 0.7, Lr: 0.56, nf: 3.5, nr: 3.9,
  shoulder: curve([[-2.16, 0.712], [-1.98, 0.752], [-1.6, 0.822], [-1.2, 0.875], [-0.8, 0.913], [0, 0.937], [1, 0.952], [1.7, 0.957], [2.1, 0.952], [2.4, 0.947]]),
  F: curve([[0.17, -0.1], [0.2, -0.035], [0.235, -0.006], [0.3, 0], [0.42, -0.002], [0.49, -0.012], [0.525, -0.028], [0.56, -0.042], [0.75, -0.062], [0.895, -0.09], [0.912, -0.098], [0.93, -0.122]]),
  R: curve([[0.17, -0.09], [0.235, -0.03], [0.28, -0.004], [0.34, 0], [0.47, -0.002], [0.51, -0.01], [0.526, -0.03], [0.54, -0.052], [0.6, -0.052], [0.78, -0.05], [0.88, -0.064], [0.93, -0.1]]),
  side: curve([[0.17, -0.06], [0.215, -0.026], [0.26, -0.012], [0.42, 0.002], [0.55, 0.006], [0.7, 0.002], [0.764, -0.002], [0.784, -0.01], [0.86, -0.02], [0.9, -0.033], [0.918, -0.047], [0.93, -0.07]]),
  flare: 0.017, crown: curve([[-2.03, 0], [-1.85, 0.018], [-1.2, 0.04], [-0.66, 0.046]]),
  crease: [0.32, 0.7], bulge: 0.014, bodyHandles: true, mirrorPaint: true, bumperTrim: 0, stripPaint: true,
  strips: [[-0.785, 0.48], [0.505, 0.975]], bumperLine: 0.535,
  intakes: [[0, 0.36, 0.225, 0.4], [0.43, 0.66, 0.235, 0.38]],
}
const e46Front = {
  holes: [[0.27, 0.705, 0.555, 0.895], [0.72, 0.88, 0.575, 0.895]],
  build({ S, B, mats: M }) {
    const [lamp, turn] = this.holes, on = at(B)
    well(S, B, lamp, 0.075, M.trim, M.under)
    for (const [s, r] of [[0.375, 0.058], [0.578, 0.064]]) {
      reflector(S, B, s, 0.722, r, 0.068, M)
      // Corona rings round both units
      for (const k of [1, -1]) S.place(M.head, new T.TorusGeometry(r + 0.003, 0.0034, 8, 48), flipX(B(s, 0.722, -0.012), k), flipX(facing(B, s, 0.722), k))
    }
    S.both(M.lens, 24, 8, (u, v) => B(mix(lamp[0], lamp[1], u), mix(lamp[2], lamp[3], v), 0.0015))
    frame(S, B, M.gap, ...lamp, 0.006)
    jewelled(S, B, M.clear, turn[0], turn[1], turn[2], turn[3], { ribs: 14, lift: 0.004 })
    frame(S, B, M.gap, ...turn, 0.005)
    kidney(S, B, M, 0.13, 0.715, 0.106, 0.112, { slats: 10, shape: 4 })
    S.strip(M.gap, 60, (t, off) => on(mix(-0.9, 0.9, t), 0.912, off), 0.006)
    reflector(S, B, 0.55, 0.305, 0.042, 0.062, M, { lit: M.ice, ringed: M.trim })
  },
}
const e46Tail = {
  holes: [],
  build({ S, B, mats: M }) {
    const a = 0.36, m = 0.6, b = 0.88, c = 0.66, d = 0.87
    S.both(M.gloss, 30, 4, (u, v) => B(mix(a - 0.01, b + 0.01, u), mix(c - 0.012, d + 0.012, v), 0.0025))
    jewelled(S, B, M.red, a, m + 0.06, c, 0.735, { ribs: 12, off: 0.003, lift: 0.009 })
    jewelled(S, B, M.ruby, m + 0.064, b, c, 0.8, { ribs: 9, off: 0.003, lift: 0.01 })
    jewelled(S, B, M.back, a, a + 0.13, 0.741, d, { ribs: 7, off: 0.003, lift: 0.009 })
    jewelled(S, B, M.amber, a + 0.134, m + 0.06, 0.741, d, { ribs: 9, off: 0.003, lift: 0.009 })
    jewelled(S, B, M.ice, m + 0.064, b, 0.806, d, { ribs: 9, off: 0.003, lift: 0.009 })
    jewelled(S, B, M.ruby, 0.5, 0.66, 0.29, 0.318, { off: 0.002, lift: 0.005 })
  },
}
const coupe46 = {
  ...e46Body, lampFront: e46Front, lampRear: e46Tail, plate: 0.72, badge: -0.02, rim: 'double', pipes: [-0.55, -0.47, 0.47, 0.55], pipe: 0.036,
  doors: [[-0.735, 0.02], [0.495, 0]], handles: [0.33], gateSide: 0.8,
  deck: (v, z) => 0.012 * sin(PI * clamp(v)),
  green: {
    w0: 0.795, w1: 0.605, bow: 0.024, a0: -1.02, a1: -0.13, b0: 1.7, b1: 0.94, back: 0.03, lf: [0.52, 0.34], lr: [0.42, 0.28], nf: 2.5, nr: 2.7,
    y: curve([[-0.2, 1.292], [0.3, 1.314], [0.7, 1.31], [0.95, 1.288]]), crown: 0.056, screen: 0.885, tail: 0.86, rwBase: 0.05, door: 0.985, post: 0,
    panes: [[null, () => 0.46], [() => 0.52, (t) => mix(1.24, 0.66, t ** 1.15)]], sticker: 0.62,
  },
  extra: ({ S, B, mats }) => { const on = at(B); S.strip(mats.paint, 50, (t, off) => on(mix(-0.7, 0.7, t), 0.925, off), 0.06, { lift: 0.006, dome: 0.018 }) },
}
// Four doors on the same platform, for the patrol car and the taxi
const saloon46 = {
  ...coupe46, doors: [[-0.735, 0.02], [0.335, 0], [0.99, 0.13]], handles: [0.17, 0.83], strips: [[-0.785, 0.32], [0.35, 0.975]], top: true,
  green: {
    ...coupe46.green, b0: 1.78, b1: 1.06, y: curve([[-0.2, 1.31], [0.3, 1.34], [0.75, 1.342], [1.08, 1.318]]), sticker: 0.79,
    panes: [[null, () => 0.295], [() => 0.375, (t) => mix(1.3, 0.79, t ** 1.15)]],
  },
}
// The E46 Compact face: separate round units under one clear cover
const roundFront = {
  holes: [[0.25, 0.88, 0.555, 0.88]],
  build({ S, B, mats: M }) {
    const [lamp] = this.holes, on = at(B)
    well(S, B, lamp, 0.075, M.trim, M.under)
    for (const [s, r] of [[0.352, 0.05], [0.545, 0.066]]) {
      reflector(S, B, s, 0.712, r, 0.066, M)
      for (const k of [1, -1]) S.place(M.head, new T.TorusGeometry(r + 0.003, 0.0034, 8, 48), flipX(B(s, 0.712, -0.01), k), flipX(facing(B, s, 0.712), k))
    }
    jewelled(S, B, M.amber, 0.7, 0.875, 0.575, 0.865, { ribs: 12, off: -0.03, lift: 0.006 })
    S.both(M.lens, 30, 8, (u, v) => B(mix(lamp[0], lamp[1], u), mix(lamp[2], lamp[3], v), 0.0015))
    frame(S, B, M.gap, ...lamp, 0.006)
    kidney(S, B, M, 0.118, 0.712, 0.098, 0.105, { slats: 9, shape: 4 })
    S.strip(M.gap, 60, (t, off) => on(mix(-0.9, 0.9, t), 0.912, off), 0.006)
    reflector(S, B, 0.55, 0.305, 0.042, 0.062, M, { lit: M.ice, ringed: M.trim })
  },
}
const roundTail = {
  holes: [[0.4, 0.86, 0.655, 0.86]],
  build({ S, B, mats: M }) {
    const [q] = this.holes
    well(S, B, q, 0.05, M.bowl, M.bowl)
    for (const [s, r, m] of [[0.5, 0.058, M.red], [0.655, 0.062, M.red], [0.79, 0.04, M.amber]]) for (const k of [1, -1]) {
      const p = flipX(B(s, 0.755, -0.044), k), d = flipX(facing(B, s, 0.755), k)
      S.place(M.chrome, new T.TorusGeometry(r, 0.006, 8, 44).translate(0, 0, 0.018), p, d)
      S.place(m, new T.SphereGeometry(r, 28, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.45, 1).rotateX(PI / 2), p, d)
      if (s === 0.5) S.place(M.back, new T.SphereGeometry(0.02, 18, 8, 0, PI * 2, 0, PI / 2).rotateX(PI / 2).translate(0, 0, 0.022), p, d)
    }
    S.both(M.lens, 24, 8, (u, v) => B(mix(q[0], q[1], u), mix(q[2], q[3], v), 0.0015))
    frame(S, B, M.gap, ...q, 0.006)
    jewelled(S, B, M.ruby, 0.54, 0.7, 0.29, 0.318, { off: 0.002, lift: 0.005 })
  },
}
const compact46 = {
  ...e46Body, W: 0.868, Lr: 0.5, nr: 4.2, lampFront: roundFront, lampRear: roundTail, plate: 0.7, badge: -0.022, rim: 'sport', pipes: [-0.55, -0.44], pipe: 0.047,
  doors: [[-0.735, 0.02], [0.485, 0]], handles: [0.32], gateSide: 0.88,
  intakes: [[0, 0.4, 0.215, 0.42], [0.45, 0.68, 0.235, 0.38]],
  shoulder: curve([[-2.16, 0.712], [-1.98, 0.752], [-1.6, 0.822], [-1.2, 0.875], [-0.8, 0.913], [0, 0.937], [1, 0.954], [1.6, 0.957], [2.1, 0.95]]),
  green: {
    ...coupe46.green, b0: 1.95, b1: 1.38, back: 0.02, lr: [0.36, 0.26], nr: 3.4, rwBase: 0.12, tail: 0.9, sticker: 0.68,
    y: curve([[-0.2, 1.318], [0.3, 1.344], [0.9, 1.342], [1.38, 1.312]]), crown: 0.058,
    panes: [[null, () => 0.45], [() => 0.515, (t) => mix(1.5, 1.06, t ** 1.25)]],
  },
  extra: ({ S, K, G, mats }) => {
    // Roof wing
    S.strip(mats.gloss, 50, (t, off) => { const k = mix(-1, 1, t), q = K(3 - abs(k) * 0.92, 0.985, off); return [q[0] * sign(k || 1), q[1] + 0.012, q[2] + 0.03] }, 0.13, { lift: 0.004, dome: 0.016 })
  },
}

// ── Volkswagen Golf IV ──
const golfFront = {
  holes: [[0.4, 0.86, 0.55, 0.9], [0.54, 0.7, 0.262, 0.355]],
  build({ S, B, mats: M }) {
    const [q] = this.holes, on = at(B)
    well(S, B, q, 0.07, M.trim, M.bowl)
    reflector(S, B, 0.49, 0.735, 0.058, 0.064, M); reflector(S, B, 0.645, 0.735, 0.07, 0.066, M)
    jewelled(S, B, M.amber, 0.745, 0.852, 0.575, 0.88, { ribs: 9, off: -0.03, lift: 0.004 })
    S.both(M.lens, 28, 8, (u, v) => B(mix(q[0], q[1], u), mix(q[2], q[3], v), 0.0015))
    frame(S, B, M.gap, ...q, 0.006)
    // Barred grille
    S.plate(M.under, (a, b, off) => B(a * 0.372, 0.73 + b * 0.165, off), { n: 9, off: 0.002, seg: 60 })
    S.patch(M.under, 30, 4, (u, v) => on(mix(-0.372, 0.372, u), mix(0.565, 0.89, v), 0.002))
    for (const n of [0.6, 0.665, 0.73, 0.795, 0.86]) S.strip(M.trim, 40, (t, off) => on(mix(-0.37, 0.37, t), n, off), 0.021, { lift: 0.003, dome: 0.008 })
    S.strip(M.gap, 60, (t, off) => on(mix(-0.9, 0.9, t), 0.912, off), 0.006)
    fogs(S, B, M, [0.54, 0.7, 0.262, 0.355])
  },
}
const golfTail = {
  holes: [],
  build({ S, B, mats: M }) {
    const a = 0.53, b = 0.86
    S.both(M.gloss, 24, 6, (u, v) => B(mix(a - 0.01, b + 0.01, u), mix(0.575, 0.925, v), 0.0025))
    jewelled(S, B, M.red, a, b, 0.8, 0.915, { ribs: 13, off: 0.003, lift: 0.01 })
    jewelled(S, B, M.amber, a + 0.12, b, 0.725, 0.794, { ribs: 9, off: 0.003, lift: 0.01 })
    jewelled(S, B, M.back, a, a + 0.116, 0.725, 0.794, { ribs: 5, off: 0.003, lift: 0.01 })
    jewelled(S, B, M.ruby, a, b, 0.585, 0.719, { ribs: 13, off: 0.003, lift: 0.01 })
    jewelled(S, B, M.ruby, 0.52, 0.66, 0.29, 0.318, { off: 0.002, lift: 0.005 })
  },
}
const golf4 = {
  ...e36, W: 0.862, front: -2.063, Lf: 0.62, Lr: 0.46, nf: 3.7, nr: 4.4,
  shoulder: curve([[-2.07, 0.722], [-1.9, 0.768], [-1.6, 0.83], [-1.2, 0.884], [-0.8, 0.918], [0, 0.938], [1, 0.955], [2.08, 0.962]]),
  F: curve([[0.17, -0.1], [0.2, -0.04], [0.235, -0.008], [0.3, 0], [0.47, 0], [0.505, -0.008], [0.525, -0.03], [0.54, -0.046], [0.75, -0.062], [0.895, -0.09], [0.912, -0.1], [0.93, -0.125]]),
  R: curve([[0.17, -0.09], [0.235, -0.03], [0.28, -0.004], [0.32, 0], [0.48, 0], [0.508, -0.006], [0.524, -0.022], [0.54, -0.044], [0.6, -0.046], [0.78, -0.042], [0.88, -0.05], [0.93, -0.072]]),
  crown: curve([[-1.94, 0], [-1.8, 0.016], [-1.2, 0.04], [-0.66, 0.046]]), crease: [0.55, 0.72], bulge: 0.008, flare: 0.016,
  strips: [[-0.785, 0.09], [0.115, 0.975]], bumperTrim: 0.47, mirrorPaint: true,
  intakes: [[0, 0.46, 0.235, 0.36]], lampFront: golfFront, lampRear: golfTail, plate: 0.68, badge: 0, rim: 'blade', pipes: [-0.55, -0.47], pipe: 0.034,
  doors: [[-0.735, 0.02], [0.13, 0], [1.13, -0.15]], handles: [-0.03, 0.8], gateSide: 0.5,
  green: {
    ...compact36.green, a0: -1.06, a1: -0.2, b0: 2.0, b1: 1.68, lr: [0.32, 0.26], nr: 3.6, w1: 0.632, rwBase: 0.09, sticker: 0.7, tail: 0.84,
    y: curve([[-0.25, 1.36], [0.3, 1.392], [1, 1.392], [1.7, 1.345]]), crown: 0.056,
    panes: [[null, () => 0.09], [() => 0.165, (t) => mix(1.12, 1.03, t)], [(t) => mix(1.18, 1.09, t), (t) => mix(1.42, 1.3, t)]],
  },
  extra: ({ S, K, mats }) => S.strip(mats.paint, 50, (t, off) => { const k = mix(-1, 1, t), q = K(3 - abs(k) * 0.9, 0.985, off); return [q[0] * sign(k || 1), q[1] + 0.008, q[2] + 0.02] }, 0.1, { lift: 0.002, dome: 0.014 }),
}

// ── #DRYFTEM Official Team: the coupe stripped for drifting ──
const teamFront = {
  holes: e46Front.holes,
  build({ S, B, model, mats: M }) {
    const [lamp, turn] = this.holes, on = at(B), own = (color, e) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: e, roughness: 0.25 })
    // Rings stay on as daytime running lights; the corner lenses are smoked.
    const ring = model.team === 1 ? own(0xeaf4ff, 1.5) : own(0xff9a12, 1.3), yellow = own(0xffa21c, 0.45), smoked = M.pair(() => own(0x33190c, 0.05))
    well(S, B, lamp, 0.075, M.trim, M.under)
    // Inner unit burns, the outer one makes way for an air duct.
    reflector(S, B, 0.375, 0.722, 0.058, 0.068, M, { ringed: M.gloss })
    for (const k of [1, -1]) {
      const p = flipX(B(0.375, 0.722, -0.01), k), d = flipX(facing(B, 0.375, 0.722), k)
      S.place(ring, new T.TorusGeometry(0.05, 0.0062, 10, 48), p, d)
      if (model.team === 2) S.place(yellow, new T.SphereGeometry(0.043, 24, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.3, 1).rotateX(PI / 2), flipX(B(0.375, 0.722, -0.02), k), d)
      const q = flipX(B(0.578, 0.722, -0.004), k), e = flipX(facing(B, 0.578, 0.722), k)
      S.place(M.gloss, new T.RingGeometry(0.052, 0.074, 40), q, e)
      S.place(M.trim, new T.LatheGeometry([[0.052, 0], [0.047, -0.02], [0.044, -0.07]].map((a) => new T.Vector2(...a)), 36).rotateX(PI / 2), q, e)
      for (let i = -3; i <= 3; i++) S.place(M.bowl, new T.BoxGeometry(2 * Math.sqrt(0.046 ** 2 - (i * 0.0125) ** 2), 0.0022, 0.003).translate(0, i * 0.0125, -0.03), q, e)
    }
    S.both(M.lens, 24, 8, (u, v) => B(mix(lamp[0], 0.488, u), mix(lamp[2], lamp[3], v), 0.0015))
    S.both(M.gloss, 14, 6, (u, v) => B(mix(0.488, 0.5, u), mix(lamp[2], lamp[3], v), 0))
    frame(S, B, M.gap, ...lamp, 0.006)
    jewelled(S, B, smoked, turn[0], turn[1], turn[2], turn[3], { ribs: 14, lift: 0.004 })
    frame(S, B, M.gap, ...turn, 0.005)
    kidney(S, B, M, 0.13, 0.715, 0.106, 0.112, { slats: 10, shape: 4, rim: model.team === 1 ? M.gloss : M.chrome })
    S.strip(M.gap, 60, (t, off) => on(mix(-0.9, 0.9, t), 0.912, off), 0.006)
  },
}
const team46 = { ...coupe46, cut: 0.53, strips: [], intakes: [], lampFront: teamFront, plate: 0.4, rim: 'multi' }

export function specFor(model) {
  if (model.team) return team46
  if (model.golf) return golf4
  if (model.wagon) return touring36
  if (model.turbo) return compact46
  if (model.saloon) return saloon46
  if (model.coupe) return coupe46
  return model.chameleon ? { ...compact36, rim: 'cross', extra: spoiler('paint'), bumperTrim: 0, stripPaint: true } : compact36
}