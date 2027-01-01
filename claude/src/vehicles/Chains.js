import * as T from '../../three.js'

// Snow chains of one wheel: a side chain on each wall of the tyre and links
// laid across the tread. One small mesh, turning together with the wheel.
const R = 0.333, W = 0.113, LINKS = 12
let shape, steel
function build() {
  const p = [], index = []
  const tube = (points, r, closed) => {
    const n = points.length, first = p.length / 3
    for (let i = 0; i < n; i++) {
      const a = points[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
      const d = new T.Vector3().subVectors(b, a).normalize(), u = new T.Vector3(1, 0.3, 0.2).cross(d).normalize(), v = new T.Vector3().crossVectors(d, u)
      // Alternately thick and thin: reads as links from a few metres.
      const k = r * (i % 2 ? 1.25 : 0.75)
      for (let j = 0; j < 4; j++) {
        const t = (j * Math.PI) / 2
        const q = points[i].clone().addScaledVector(u, Math.cos(t) * k).addScaledVector(v, Math.sin(t) * k)
        p.push(q.x, q.y, q.z)
      }
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < 4; j++) {
      const a = first + i * 4 + j, b = first + i * 4 + (j + 1) % 4, c = first + ((i + 1) % n) * 4 + j, d = first + ((i + 1) % n) * 4 + (j + 1) % 4
      index.push(a, c, b, b, c, d)
    }
  }
  const at = (x, r, a) => new T.Vector3(x, Math.cos(a) * r, Math.sin(a) * r)
  for (const s of [-1, 1]) tube(Array.from({ length: 48 }, (_, i) => at(s * W, 0.272, (i / 48) * Math.PI * 2)), 0.0075, true)
  for (let k = 0; k < LINKS; k++) {
    const a = (k / LINKS) * Math.PI * 2, lean = (k % 2 ? 1 : -1) * 0.13, row = []
    row.push(at(-W, 0.272, a - lean), at(-W, 0.303, a - lean), at(-0.098, 0.325, a - lean * 0.9))
    for (let i = 0; i <= 8; i++) { const x = -0.075 + (i / 8) * 0.15; row.push(at(x, R, a + (x / 0.113) * lean)) }
    row.push(at(0.098, 0.325, a + lean * 0.9), at(W, 0.303, a + lean), at(W, 0.272, a + lean))
    tube(row, 0.0085, false)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
export function chains() {
  shape ||= build()
  steel ||= new T.MeshStandardMaterial({ color: 0xa9adb0, metalness: 0.85, roughness: 0.38, side: T.DoubleSide })
  const mesh = new T.Mesh(shape, steel)
  mesh.visible = false
  return mesh
}
