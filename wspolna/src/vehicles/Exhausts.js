import * as T from '../../three.js'
// Tail pipes and the line under the floor for every exhaust of the workshop.
const { PI, sin, cos } = Math
const metal = (color, roughness, metalness = 0.9) => new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
let M
const mats = () => (M ||= {
  steel: metal(0xc9ccce, 0.2), raw: metal(0x8b8f92, 0.42), tin: metal(0xa9a294, 0.5, 0.6), rust: metal(0x7a4a2b, 0.85, 0.25), black: metal(0x25282b, 0.5, 0.5),
  soot: new T.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 1, side: T.DoubleSide }), weld: metal(0xe2e0d8, 0.3),
  // Heat colours beside a weld, from the seam outwards.
  tint: [0xb7a06c, 0x95747a, 0x6b6a92, 0x7f9cb0].map((c) => metal(c, 0.24)),
})
const turn = (points, seg = 36) => new T.LatheGeometry(points.map((p) => new T.Vector2(...p)), seg).rotateX(PI / 2)
const add = (group, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m }
// A bead laid by hand: overlapping drops round the pipe.
function bead(group, r, x, y, z, axis) {
  const g = new T.TorusGeometry(r, 0.0032, 6, 40), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.035 * Math.abs(sin(a * 14)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) + 0.0012 * sin(a * 28)) }
  g.computeVertexNormals()
  const m = add(group, g, mats().weld, x, y, z)
  if (axis) m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), axis)
}
function halo(group, r, x, y, z, side = 1, axis) {
  mats().tint.forEach((mat, i) => {
    const d = (0.006 + i * 0.008) * side, m = add(group, new T.CylinderGeometry(r * 1.006, r * 1.006, 0.008, 36, 1, true), mat, x, y, z)
    const a = axis || new T.Vector3(0, 0, 1)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a); m.position.addScaledVector(a, d)
  })
}
function outlet(group, r, x, y, z, length, mat) {
  add(group, turn([[r * 0.95, -length], [r, -0.01], [r * 1.03, 0.014], [r * 1.01, 0.022], [r * 0.92, 0.014], [r * 0.88, -0.02]]), mat, x, y, z)
  add(group, turn([[r * 0.88, -0.02], [r * 0.86, -length * 0.8], [0.001, -length * 0.8]]), mats().soot, x, y, z)
}
const builders = {
  sport(g, at) { const m = mats(); for (const [x, y, z] of at) outlet(g, 0.0515, x, y, z - 0.005, 0.2, m.steel) },
  open(g, at, sides) { const m = mats(); for (const [x, y, z] of sides) { outlet(g, 0.078, x, y + 0.006, z + 0.012, 0.3, m.raw); for (const d of [-0.11, -0.17]) add(g, new T.TorusGeometry(0.078, 0.0035, 6, 32), m.black, x, y + 0.006, z + d) } },
  can(g, at, sides) {
    const m = mats()
    for (const [x, y, z] of sides) {
      add(g, turn([[0.001, -0.33], [0.082, -0.33], [0.092, -0.315], [0.092, -0.03], [0.082, -0.012], [0.05, -0.012]], 44), m.tin, x, y + 0.01, z + 0.01)
      outlet(g, 0.054, x, y + 0.01, z + 0.07, 0.12, m.steel)
      for (const d of [-0.3, -0.045]) add(g, new T.TorusGeometry(0.092, 0.004, 6, 40), m.rust, x, y + 0.01, z + d)
      add(g, new T.CylinderGeometry(0.0935, 0.0935, 0.02, 40, 1, true).rotateX(PI / 2), m.rust, x, y + 0.01, z - 0.18)
    }
  },
  ziomek(g, at) {
    const m = mats()
    for (const [x, y, z] of at) {
      outlet(g, 0.0515, x, y, z + 0.014, 0.24, m.steel)
      bead(g, 0.0516, x, y, z - 0.05); halo(g, 0.0516, x, y, z - 0.05, 1); halo(g, 0.0516, x, y, z - 0.05, -1)
    }
  },
}
// Swaps the tail pipes of a car. The factory ones stay in the group, only hidden.
export function fitTips(tips, kind) {
  const u = tips.userData
  if (u.kind === kind) return
  u.stock ??= [...tips.children]
  u.sets ??= {}
  const build = builders[kind]
  if (build && !u.sets[kind]) {
    const g = (u.sets[kind] = new T.Group()), sides = []
    for (const s of [-1, 1]) { const own = u.at.filter((p) => p[0] * s > 0); if (own.length) sides.push([own.reduce((n, p) => n + p[0], 0) / own.length, own[0][1], own[0][2]]) }
    build(g, u.at, sides)
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true })
    tips.add(g)
  }
  for (const o of u.stock) o.visible = !build
  for (const k in u.sets) u.sets[k].visible = k === kind
  u.kind = kind
}

// The line from the gearbox to the rear bumper, shown in the open workshop view.
export function exhaustLine(end) {
  const root = new T.Group(), sets = {}, m = mats()
  const path = [[-0.3, 0.3, -0.9], [-0.22, 0.2, -0.5], [-0.2, 0.18, 0.3], [-0.34, 0.2, 1.0], [-0.42, 0.2, 1.55]].map((p) => new T.Vector3(...p)), curve = new T.CatmullRomCurve3(path)
  const tube = (g, r, mat) => add(g, new T.TubeGeometry(curve, 80, r, 20), mat)
  const box = (g, r, half, mat, x, y, z) => add(g, turn([[r * 0.4, -half], [r, -half * 0.84], [r, half * 0.84], [r * 0.4, half]]), mat, x, y, z)
  const make = {
    sport(g) { tube(g, 0.032, m.raw); box(g, 0.07, 0.2, m.steel, -0.2, 0.19, 0.2); box(g, 0.12, 0.2, m.steel, -0.42, 0.21, end - 0.36) },
    open(g) { tube(g, 0.041, m.raw); add(g, new T.CylinderGeometry(0.041, 0.041, end - 1.66, 24).rotateX(PI / 2), m.raw, -0.42, 0.2, (1.5 + end - 0.16) / 2) },
    can(g) { tube(g, 0.03, m.rust); box(g, 0.065, 0.17, m.rust, -0.2, 0.19, 0.2); box(g, 0.12, 0.22, m.tin, -0.42, 0.21, end - 0.36); for (const d of [-0.5, -0.22]) add(g, new T.TorusGeometry(0.12, 0.005, 6, 40), m.rust, -0.42, 0.21, end + d) },
    ziomek(g) {
      tube(g, 0.038, m.steel); box(g, 0.082, 0.23, m.steel, -0.2, 0.19, 0.2); box(g, 0.125, 0.22, m.steel, -0.42, 0.21, end - 0.36)
      // Every bend is cut and welded from segments.
      for (const t of [0.06, 0.13, 0.2, 0.28, 0.63, 0.7, 0.77, 0.84, 0.91]) { const p = curve.getPointAt(t), a = curve.getTangentAt(t); bead(g, 0.0388, p.x, p.y, p.z, a); halo(g, 0.0378, p.x, p.y, p.z, 1, a); halo(g, 0.0378, p.x, p.y, p.z, -1, a) }
      for (const d of [-0.19, 0.19]) bead(g, 0.0825, -0.2, 0.19, 0.2 + d)
      for (const d of [-0.18, 0.18]) bead(g, 0.1255, -0.42, 0.21, end - 0.36 + d)
    },
  }
  root.userData.fit = (kind) => {
    if (make[kind] && !sets[kind]) { make[kind]((sets[kind] = new T.Group())); sets[kind].traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); root.add(sets[kind]) }
    for (const k in sets) sets[k].visible = k === kind
    return !!make[kind]
  }
  return root
}
