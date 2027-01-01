import * as T from '../../three.js'
import { Sculptor } from '../vehicles/Sculpt.js'
import { batch } from '../vehicles/VehicleFactory.js'
import { random } from '../sudety/SudetyTextures.js'
import { dress, palette } from './Dress.js'

// Detail for the buildings that already stand at ASPAL. Everything here sits on
// their walls and roofs, so the collision map stays exactly as it was.
const { sin, cos, PI } = Math
const board = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; draw(c.getContext('2d'), map); return map }
const plain = (map, U, more) => dress(new T.MeshStandardMaterial({ map, roughness: 0.6, side: T.DoubleSide, ...more }), U)

export function paddock(mesh, at, original, startLine) {
  const U = mesh.material.uniforms, M = palette(U), root = new T.Group(), rand = random(31), people = []
  mesh.add(root)
  const all = new T.Group()
  root.add(all)
  const local = (x, z, yaw) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; all.add(g); return [new Sculptor(() => g), g] }
  const shutter = (S, x, y, z, w, h, along) => {
    // along: 0 faces +z, 1 faces +x
    const n = Math.round(h / 0.105), p = (a, b, c) => (along ? [z + c, b, x - a] : [x + a, b, z + c])
    S.patch(M.shutter, 1, n * 4, (u, v) => p((u - 0.5) * w, y + v * h, 0.018 * Math.abs(sin(v * n * PI))))
    for (const s of [-1, 1]) S.rod(M.dark, p((s * w) / 2, y, 0.02), p((s * w) / 2, y + h + 0.1, 0.02), 0.06, 0.06, 4)
    S.rod(M.dark, p(-w / 2, y + h + 0.09, 0.1), p(w / 2, y + h + 0.09, 0.1), 0.15, 0.15, 12)
    S.rod(M.dark, p(-w / 2, y + 0.04, 0.03), p(w / 2, y + 0.04, 0.03), 0.035, 0.035, 6)
  }

  // ── Pit boxes: shutters, doors, gutters, a terrace with spectators ──
  const cloth = board(1024, 128, (g) => {
    g.fillStyle = '#14171a'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#e8772a'; g.fillRect(0, 116, 1024, 12)
    g.font = 'italic 900 84px Arial'; g.textBaseline = 'middle'; g.fillStyle = '#ffb631'; g.fillText('#', 30, 62); g.fillStyle = '#efece2'; g.fillText('DRYFTEM', 80, 62)
    g.font = 'italic 900 54px Arial'; g.fillStyle = '#c9ccd0'; g.fillText('OFFICIAL TEAM', 560, 64)
  })
  const banner = plain(cloth, U), boxes = []
  for (let i = 0; i < 7; i++) {
    const side = original ? -1 : 1, s = original ? 96 + i * 9 : 687 + i * 9, [x, , z, a] = at(s, 15 * side)
    const [S, g] = local(x, z, -a + (side < 0 ? 0 : PI))
    boxes.push(g)
    // local +x looks at the road; the wall is at 3.5, its dark inset at 3.64
    shutter(S, 0.75, 0.02, 3.66, 5.1, 3.0, 1)
    S.block(M.white, 3.67, 1.05, 2.85, 0.06, 2.1, 0.95, 0.02); S.rod(M.steel, [3.73, 1.0, 3.18], [3.73, 1.14, 3.18], 0.018)
    S.block(M.steel, 3.72, 3.5, 0, 0.14, 0.09, 8.9, 0.02); S.rod(M.steel, [3.72, 3.5, 4.35], [3.72, 0.05, 4.35], 0.05)
    S.block(M.dark, 3.85, 3.38, 0.75, 0.3, 0.07, 0.5, 0.02); S.block(M.lamp, 3.86, 3.335, 0.75, 0.22, 0.03, 0.42, 0.01)
    // Roof: parapet, railing, plant
    S.block(M.concrete, 0, 4.4, 0, 7.1, 0.1, 8.95, 0.02)
    for (const u of [-3.4, 3.4]) for (const h of [4.95, 5.4]) S.rod(M.steel, [u, h, -4.4], [u, h, 4.4], 0.022, 0.022, 6)
    for (const u of [-3.4, 3.4]) for (let k = -2; k <= 2; k++) S.rod(M.steel, [u, 4.4, k * 2.2], [u, 5.4, k * 2.2], 0.024, 0.024, 6)
    if (i % 3 === 1) { S.block(M.white, -1.6, 4.85, 2.6, 1.0, 0.8, 0.9, 0.03); S.rod(M.dark, [-1.09, 4.85, 2.6], [-1.05, 4.85, 2.6], 0.3, 0.3, 20) }
    if (i % 2) { const b = new T.Mesh(new T.PlaneGeometry(6.4, 0.8), banner); b.position.set(3.45, 4.95, 0); b.rotation.y = PI / 2; g.add(b) }
    // Things that belong to a pit, tight against the wall
    for (let k = 0; k < 3; k++) S.add(new T.TorusGeometry(0.24, 0.085, 8, 24).rotateX(PI / 2).translate(3.9, 0.09 + k * 0.17, -3.75), M.rubber)
    if (i % 2 === 0) { S.block(M.red, 3.92, 0.5, 3.95, 0.4, 0.82, 0.6, 0.02); for (let k = 0; k < 4; k++) S.rod(M.steel, [4.13, 0.25 + k * 0.18, 3.72], [4.13, 0.25 + k * 0.18, 4.18], 0.01, 0.01, 5) }
    const count = 5 + Math.floor(rand() * 5)
    for (let k = 0; k < count; k++) people.push([g, 2.95 - (k % 3 === 2 ? 0.7 + rand() * 0.5 : rand() * 0.15), 4.45, (k / count - 0.45) * 8 + rand() * 0.5, PI / 2 + (rand() - 0.5) * 0.9])
  }

  // ── Classic Customs workshop ──
  {
    const [S, g] = local(-61, -88, 0)
    for (let i = 0; i < 4; i++) {
      const x = -11.1 + i * 7.4
      shutter(S, x, 0.02, 0.1, 5.8, 4.3, 0)
      S.block(M.concrete, x + 3.7, 2.4, 0.08, 0.5, 4.8, 0.16, 0.02)
      for (let k = 0; k < 6; k++) S.block(k % 2 ? M.black : M.yellow, x + 3.08, 0.12 + k * 0.2, 0.2, 0.14, 0.2, 0.02, 0.003)
      S.rod(M.dark, [x, 4.95, 0.05], [x, 5.05, 0.42], 0.02); S.rod(M.dark, [x, 5.05, 0.45], [x, 4.96, 0.52], 0.05, 0.15, 16); S.rod(M.lamp, [x, 4.955, 0.52], [x, 4.945, 0.525], 0.12, 0.12, 16)
    }
    // Ribbon windows, parapet, downpipes
    S.block(M.steel, 0, 7.02, 0.1, 30.2, 0.1, 0.3, 0.02)
    for (const x of [-14.8, 14.8]) S.rod(M.steel, [x, 6.9, 0.12], [x, 0.05, 0.12], 0.06)
    for (const x of [-9, -2, 6]) { S.block(M.steel, x, 7.4, -4, 1.3, 0.75, 1.1, 0.03); S.rod(M.dark, [x, 7.78, -4], [x, 7.95, -4], 0.4, 0.4, 20) }
    for (let k = 0; k < 5; k++) S.add(new T.TorusGeometry(0.24, 0.085, 8, 24).rotateX(PI / 2).translate(-14.35, 0.09 + k * 0.17, 0.42), M.rubber)
    const sign = board(2048, 192, (c, map) => {
      const paint = () => {
        c.fillStyle = '#15181a'; c.fillRect(0, 0, 2048, 192); c.strokeStyle = '#c8892b'; c.lineWidth = 6; c.strokeRect(6, 6, 2036, 180)
        c.textBaseline = 'middle'; c.font = 'italic 900 104px Arial'; c.fillStyle = '#efece2'; c.fillText('CLASSIC CUSTOMS', 225, 100, 960)
        c.fillStyle = '#ffae35'; c.fillText('GARAGE  /  ZIOMEK', 1235, 100, 780)
      }
      paint()
      const logo = new Image()
      logo.onload = () => { c.drawImage(logo, 24, 10, 172, 172); map.needsUpdate = true }
      logo.src = '../beta/ccg.png'
    })
    const m = new T.Mesh(new T.PlaneGeometry(19, 1.78), plain(sign, U, { emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.12 }))
    m.position.set(0, 5.9, 0.2); g.add(m)
    S.block(M.dark, 0, 5.9, 0.12, 19.2, 1.95, 0.1, 0.02)
  }

  // ── Gantry: lattice over the plain beam, lettering on both faces ──
  {
    const [x, , z, a] = at(startLine, 0), [S, g] = local(x, z, -a)
    for (const k of [-1, 1]) {
      for (const f of [-0.31, 0.31]) {
        S.rod(M.steel, [-7.2, 6.62, f * 1.1], [7.2, 6.62, f * 1.1], 0.035, 0.035, 8)
        for (const e of [-0.31, 0.31]) S.rod(M.steel, [k * 6.85 + e, 0, f], [k * 6.85 + e, 5.4, f], 0.03, 0.03, 8)
        for (let i = 0; i < 9; i++) S.rod(M.steel, [k * 6.85 - 0.31 * (i % 2 ? 1 : -1), i * 0.6, f], [k * 6.85 + 0.31 * (i % 2 ? 1 : -1), (i + 1) * 0.6, f], 0.014, 0.014, 5)
      }
      S.block(M.concrete, k * 6.85, 0.12, 0, 0.8, 0.24, 0.8, 0.03)
      for (const x1 of [-4.5, -1.5, 1.5, 4.5]) { S.block(M.dark, x1, 5.3, k * 0.45, 0.32, 0.2, 0.24, 0.03); S.block(M.lamp, x1, 5.19, k * 0.45, 0.26, 0.02, 0.19, 0.005) }
    }
    const text = board(2048, 144, (c) => {
      c.fillStyle = '#101315'; c.fillRect(0, 0, 2048, 144); c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = 'italic 900 118px Arial'
      c.fillStyle = '#efece2'; c.fillText('#DRYFTEM   ·   TOR ASPAL', 1024, 78, 1900)
    })
    const face = plain(text, U, { emissive: 0xffffff, emissiveMap: text, emissiveIntensity: 0.1 })
    for (const k of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(12.6, 0.89), face); m.position.set(0, 5.96, k * 0.285); if (k < 0) m.rotation.y = PI; g.add(m) }
  }

  // One mesh per material for all buildings together
  const signs = []
  for (const g of [...all.children]) {
    g.updateMatrix()
    for (const o of [...g.children]) {
      o.updateMatrix()
      if (o.material.map) { o.applyMatrix4(g.matrix); signs.push(o); continue }
      o.geometry.applyMatrix4(o.matrix).applyMatrix4(g.matrix)
      all.add(o)
    }
  }
  const spots = people.map(([g, x, y, z, a]) => { const v = new T.Vector3(x, y, z).applyMatrix4(g.matrix); return [v, a + g.rotation.y] })
  for (const g of [...all.children]) if (g.isGroup) all.remove(g)
  batch(all)
  all.add(...signs)

  // ── Spectators ──
  const body = new T.Group(), P = new Sculptor(() => body)
  const lathe = (pts, x = 0) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 10).translate(x, 0, 0)
  P.add(lathe([[0.001, 0.8], [0.15, 0.82], [0.17, 1.0], [0.185, 1.25], [0.2, 1.38], [0.12, 1.47], [0.06, 1.5]]).scale(1.12, 1, 0.68), M.cloth ??= dress(new T.MeshStandardMaterial({ roughness: 0.95, side: T.DoubleSide }), U))
  for (const s of [-1, 1]) {
    P.rod(M.cloth, [s * 0.21, 1.4, 0], [s * 0.27, 1.12, 0.06], 0.052, 0.045, 7); P.rod(M.cloth, [s * 0.27, 1.12, 0.06], [s * 0.2, 1.02, 0.28], 0.043, 0.035, 7)
    P.rod(M.denim, [s * 0.09, 0.84, 0], [s * 0.1, 0.04, 0], 0.082, 0.055, 8); P.block(M.black, s * 0.1, 0.035, 0.04, 0.09, 0.07, 0.25, 0.02)
    P.add(new T.SphereGeometry(0.04, 7, 6).translate(s * 0.2, 1.02, 0.3), M.skin)
  }
  P.add(new T.SphereGeometry(0.108, 12, 9).scale(0.88, 1.15, 1).translate(0, 1.63, 0.01), M.skin)
  P.add(new T.SphereGeometry(0.114, 12, 6, 0, PI * 2, 0, 1.45).scale(0.92, 1.1, 1.03).translate(0, 1.65, -0.008), M.black)
  batch(body)
  const o = new T.Object3D(), c = new T.Color(), crowd = []
  for (const part of body.children) {
    const m = new T.InstancedMesh(part.geometry, part.material, spots.length)
    spots.forEach(([v, a], i) => {
      const k = 0.93 + 0.12 * ((i * 0.618) % 1)
      o.position.copy(v); o.rotation.y = a; o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
      if (part.material === M.cloth) m.setColorAt(i, c.set([0x20242a, 0xb23a1c, 0x8d9094, 0x2e4058, 0xc9c4b6, 0x4d5a3c, 0x141517, 0xc07a1e][(i * 5) % 8]))
    })
    m.frustumCulled = false; crowd.push(m); root.add(m)
  }
  for (const m of all.children) m.frustumCulled = false
  return {
    refresh() {
      const on = !!U.modern.value
      all.visible = on
      for (const m of crowd) m.visible = on && !!U.fx.value[15]
    },
  }
}
