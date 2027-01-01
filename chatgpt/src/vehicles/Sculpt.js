import * as T from '../../three.js'

// Geometry tools for the remastered cars. Panels are sampled from continuous
// functions and take their normals from the function, not from the triangles,
// so reflections run unbroken across panel joints and wheel arches.
const { abs, sin, cos, PI, min, max, hypot, sign } = Math
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v))
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v) }

// Monotone cubic through [x, y] knots: no overshoot between close knots.
export function curve(k) {
  const n = k.length, d = [], m = []
  for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]))
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]))
  return (x) => {
    if (x <= k[0][0]) return k[0][1]
    if (x >= k[n - 1][0]) return k[n - 1][1]
    let i = 0
    while (x > k[i + 1][0]) i++
    const h = k[i + 1][0] - k[i][0], t = (x - k[i][0]) / h, u = t * t, v = u * t
    return (2 * v - 3 * u + 1) * k[i][1] + (v - 2 * u + t) * h * m[i] + (3 * u - 2 * v) * k[i + 1][1] + (v - u) * h * m[i + 1]
  }
}

// Half of a car's plan outline, front centre to rear centre, by arc length.
export function outline({ W, front, rear, Lf, Lr, nf, nr }) {
  const pts = []
  const cap = (L, n, N = 160) => {
    // [x, distance from the end, normal x, normal z]
    const out = [], knee = 2 ** (-1 / n)
    const add = (x, q) => { const a = x ** (n - 1) / W, b = q ** (n - 1) / L, l = hypot(a, b); out.push([x * W, L * (1 - q), a / l, b / l]) }
    for (let i = 0; i < N; i++) { const x = (knee * i) / N; add(x, (1 - x ** n) ** (1 / n)) }
    for (let i = 0; i <= N; i++) { const q = knee * (1 - i / N); add((1 - q ** n) ** (1 / n), q) }
    return out
  }
  for (const [x, d, a, b] of cap(Lf, nf)) pts.push([x, front + d, a, -b])
  for (let i = 1; i < 60; i++) pts.push([W, mix(front + Lf, rear - Lr, i / 60), 1, 0])
  for (const [x, d, a, b] of cap(Lr, nr).reverse()) pts.push([x, rear - d, a, b])
  const S = [0]
  for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const find = (get, v) => { let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (get(m) <= v) a = m; else b = m } return a }
  const total = S.at(-1)
  return {
    total,
    at(s) {
      s = clamp(s, 0, total)
      const i = find((j) => S[j], s), t = clamp((s - S[i]) / (S[i + 1] - S[i] || 1)), p = pts[i], q = pts[i + 1]
      const a = mix(p[2], q[2], t), b = mix(p[3], q[3], t), l = hypot(a, b)
      return [mix(p[0], q[0], t), mix(p[1], q[1], t), a / l, b / l]
    },
    byZ(z) {
      const i = find((j) => pts[j][1], z)
      return mix(S[i], S[i + 1], clamp((z - pts[i][1]) / (pts[i + 1][1] - pts[i][1] || 1)))
    },
  }
}

const A = new T.Vector3(), Bv = new T.Vector3(), C = new T.Vector3()
export class Sculptor {
  constructor(route) { this.route = route }
  add(geo, m) {
    // Indicators burn side by side: the left lens has a material of its own.
    if (m.left) {
      geo.computeBoundingBox()
      const c = geo.boundingBox.getCenter(new T.Vector3())
      m.spots?.push([c.x, c.y, c.z])
      if (c.x < 0) m = m.left
    }
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()])
    const o = new T.Mesh(geo, m)
    this.route(m).add(o)
    return o
  }
  // f(u, v) -> point. The outward side is the one facing away from `core`.
  patch(m, nu, nv, f, { core = [0, 0.55], us, vs, skip, flip, around } = {}) {
    const p = [], n = [], idx = [], e = 0.0008
    const U = us || Array.from({ length: nu + 1 }, (_, i) => i / nu), V = vs || Array.from({ length: nv + 1 }, (_, i) => i / nv)
    let vote = 0
    for (const u of U) for (const v of V) {
      const q = f(u, v)
      p.push(...q)
      const g = around ? around(u, v, q) : (a, b) => f(u + a, v + b)
      A.fromArray(g(e, 0)).sub(C.fromArray(g(-e, 0)))
      Bv.fromArray(g(0, e)).sub(C.fromArray(g(0, -e)))
      A.cross(Bv)
      const l = A.length()
      if (l > 1e-14) A.multiplyScalar(1 / l); else A.set(0, 1, 0)
      vote += A.x * q[0] + A.y * (q[1] - core[1]) + A.z * (q[2] - clamp(q[2], -1.3, 1.3))
      n.push(A.x, A.y, A.z)
    }
    if (flip != null) vote = flip ? -1 : 1
    const K = V.length
    for (let i = 1; i < U.length; i++) for (let j = 1; j < K; j++) {
      if (skip?.(U[i - 1], U[i], V[j - 1], V[j])) continue
      const a = i * K + j
      idx.push(...(vote > 0 ? [a - K - 1, a - 1, a, a - K - 1, a, a - K] : [a - 1, a - K - 1, a, a, a - K - 1, a - K]))
    }
    if (vote < 0) for (let i = 0; i < n.length; i++) n[i] = -n[i]
    return this.raw(m, p, n, idx)
  }
  raw(m, p, n, idx) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    g.setIndex(idx)
    return this.add(g, m)
  }
  // The same patch on both flanks.
  both(m, nu, nv, f, o) { for (const s of [1, -1]) this.patch(m, nu, nv, (u, v) => { const q = f(u, v); return [q[0] * s, q[1], q[2]] }, o) }
  // A thin strip lying on a surface: shut lines, seals, trims.
  // on(t, off) -> point; width in metres; dome lifts the middle.
  strip(m, n, on, width, { lift = 0.0012, dome = 0, mirror = false, rows = dome ? 6 : 1 } = {}) {
    const P = [], N = [], S = [], v = new T.Vector3()
    for (let i = 0; i <= n; i++) {
      const p = new T.Vector3(...on(i / n, 0)), up = new T.Vector3(...on(i / n, 0.01)).sub(p).normalize()
      const a = new T.Vector3(...on(min(1, i / n + 0.004), 0)), b = new T.Vector3(...on(max(0, i / n - 0.004), 0))
      P.push(p); N.push(up); S.push(a.sub(b).cross(up).normalize())
    }
    for (const s of mirror ? [1, -1] : [1]) {
      const p = [], q = [], idx = []
      for (let i = 0; i <= n; i++) for (let j = 0; j <= rows; j++) {
        const k = (j / rows) * 2 - 1, h = lift + dome * Math.sqrt(max(0, 1 - k ** 4)), tilt = dome ? k * abs(k) * 0.9 : 0
        v.copy(P[i]).addScaledVector(S[i], (k * width) / 2).addScaledVector(N[i], h)
        p.push(v.x * s, v.y, v.z)
        v.copy(N[i]).addScaledVector(S[i], tilt).normalize()
        q.push(v.x * s, v.y, v.z)
        if (i && j) { const a = i * (rows + 1) + j; idx.push(...(s > 0 ? [a - rows - 2, a, a - 1, a - rows - 2, a - rows - 1, a] : [a - rows - 2, a - 1, a, a - rows - 2, a, a - rows - 1])) }
      }
      this.raw(m, p, q, idx)
    }
  }
  // A tube through points, optionally closed.
  tube(m, points, r, { closed = false, n = points.length * 3, sides = 7, mirror = false } = {}) {
    for (const s of mirror ? [1, -1] : [1]) {
      const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0] * s, p[1], p[2])), closed, 'centripetal')
      this.add(new T.TubeGeometry(path, n, r, sides, closed), m)
    }
  }
  rod(m, a, b, r, r2 = r, sides = 10) {
    const p = new T.Vector3(...a), q = new T.Vector3(...b), l = p.distanceTo(q)
    const g = new T.CylinderGeometry(r2, r, l, sides)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()))
    g.translate(...p.add(q).multiplyScalar(0.5).toArray())
    return this.add(g, m)
  }
  // Put a shape built around +Z at a point, facing `dir`.
  place(m, geo, at, dir, roll = 0) {
    if (roll) geo.rotateZ(roll)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...dir).normalize()))
    geo.translate(...at)
    return this.add(geo, m)
  }
  // Box with rounded edges; normals follow the rounding.
  block(m, x, y, z, w, h, d, r = 0.015, turn = null) {
    const a = w / 2, b = h / 2, c = d / 2
    r = min(a, b, c, r)
    const g = new T.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), q = new T.Vector3()
    const edge = (k, t) => sign(k) * max(0, t - r + (abs(k) * r) / t)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      v.set(edge(v.x, a), edge(v.y, b), edge(v.z, c))
      q.set(clamp(v.x, r - a, a - r), clamp(v.y, r - b, b - r), clamp(v.z, r - c, c - r))
      v.sub(q)
      if (v.lengthSq() < 1e-12) v.fromBufferAttribute(n, i)
      v.normalize(); n.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, r); p.setXYZ(i, q.x, q.y, q.z)
    }
    if (turn) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn, 'YXZ')))
    g.translate(x, y, z)
    return this.add(g, m)
  }
  // Rounded plate on a surface: on(a, b, off) with a, b in [-1, 1]. n is the
  // superellipse exponent: 2 round, 6 almost square.
  plate(m, on, { n = 5, dome = 0, off = 0, rings = 5, seg = 36, mirror = false } = {}) {
    const f = (u, v) => {
      const a = u * PI * 2, c = cos(a), s = sin(a), k = v / (abs(c) ** n + abs(s) ** n) ** (1 / n)
      return on(k * c, k * s, off + dome * (1 - v ** 3))
    }
    const go = mirror ? this.both : this.patch
    go.call(this, m, seg, rings, f, { vs: Array.from({ length: rings + 1 }, (_, i) => max(0.002, (i / rings) ** 0.6)) })
  }
}
export const ring = (n, on, seg = 28) => Array.from({ length: seg }, (_, i) => {
  const a = (i / seg) * PI * 2, c = cos(a), s = sin(a), k = 1 / (abs(c) ** n + abs(s) ** n) ** (1 / n)
  return on(k * c, k * s)
})
