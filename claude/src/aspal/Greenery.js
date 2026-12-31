import * as T from '../../three.js'
import { random } from '../sudety/SudetyTextures.js'
import { dress } from './Dress.js'

// Summer trees, shrubs and meadow of ASPAL. Textures are painted here; the
// trunks stand exactly where the collision posts of the old trees are.
const { sin, cos, PI, sqrt } = Math
let atlas, meadow
function paintAtlas() {
  const S = 512, c = document.createElement('canvas'), rand = random(4711)
  c.width = c.height = S * 2
  const g = c.getContext('2d')
  g.lineCap = 'round'
  const cell = (x, y, f) => { g.save(); g.translate(x * S, y * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip(); f(); g.restore() }
  const leaves = (hue, size, n) => () => {
    for (let i = 0; i < 26; i++) { const a = rand() * 7, r = 90 + rand() * 130; g.strokeStyle = '#3b3123'; g.lineWidth = 2 + rand() * 3; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + r * cos(a), 256 + r * sin(a)); g.stroke() }
    for (let i = 0; i < n; i++) {
      const a = rand() * 7, r = 238 * sqrt(rand()) * (0.78 + 0.22 * sin(a * 5 + 1)), t = i / n, l = size * (0.7 + rand() * 0.7)
      g.fillStyle = `hsl(${hue + rand() * 22 - 8},${34 + rand() * 20}%,${11 + t * 19 + rand() * 10}%)`
      g.beginPath(); g.ellipse(256 + r * cos(a), 256 + r * sin(a), l, l * 0.52, rand() * 7, 0, 7); g.fill()
    }
  }
  cell(0, 0, leaves(78, 10, 1500))
  cell(1, 0, leaves(92, 14, 1050))
  cell(0, 1, () => {
    for (let i = 0; i < 34; i++) {
      const a = rand() * 7, r = 200 * sqrt(rand()), x = 256 + r * cos(a), y = 256 + r * sin(a)
      g.strokeStyle = '#4a3626'; g.lineWidth = 3; g.beginPath(); g.moveTo(256 + r * 0.3 * cos(a), 256 + r * 0.3 * sin(a)); g.lineTo(x, y); g.stroke()
      for (let j = 0; j < 70; j++) { const b = rand() * 7, l = 26 + rand() * 24; g.strokeStyle = `hsl(${98 + rand() * 34},${22 + rand() * 16}%,${11 + rand() * 17}%)`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * cos(b), y + l * sin(b)); g.stroke() }
    }
  })
  cell(1, 1, () => {
    // Bark: birch on the left, pine on the right
    g.fillStyle = '#b9b6ac'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#5c4131'; g.fillRect(256, 0, 256, 512)
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(38,34,30,${0.3 + rand() * 0.6})`; g.fillRect(rand() * 230, rand() * 512, 10 + rand() * 70, 2 + rand() * 9) }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rand() < 0.5 ? '34,24,18' : '128,86,58'},${0.25 + rand() * 0.4})`; g.fillRect(258 + rand() * 250, rand() * 512, 3 + rand() * 12, 8 + rand() * 34) }
  })
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4
  return map
}
function paintMeadow() {
  const c = document.createElement('canvas'), rand = random(99)
  c.width = 1024; c.height = 256
  const g = c.getContext('2d')
  g.lineCap = 'round'
  for (let k = 0; k < 4; k++) for (let i = 0; i < (k === 2 ? 60 : 95); i++) {
    const x = k * 256 + 40 + rand() * 176, lean = (rand() - 0.5) * 80, h = (k === 1 ? 120 : 90) + rand() * 125, dry = rand() < (k === 1 ? 0.6 : 0.2)
    const col = dry ? `hsl(${46 + rand() * 10},${28 + rand() * 14}%,${28 + rand() * 20}%)` : `hsl(${74 + rand() * 24},${34 + rand() * 18}%,${14 + rand() * 18}%)`
    const mx = x + lean * 0.3, my = 256 - h * 0.6, ex = x + lean, ey = 256 - h
    g.strokeStyle = col; g.lineWidth = 2 + rand() * 3.4
    g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(mx, my, ex, ey); g.stroke()
    if (k === 1 && i % 4 === 0) { g.fillStyle = col; for (let j = 0; j < 9; j++) { g.beginPath(); g.ellipse(ex + (rand() - 0.5) * 9, ey + j * 4, 4.5, 2.2, rand() * 3, 0, 7); g.fill() } }
    if (k === 2 && i % 5 === 0) for (let j = 0; j < 7; j++) { g.fillStyle = col; g.beginPath(); g.ellipse(mx + (rand() - 0.5) * 46, my + rand() * 70, 17, 7, rand() * 3, 0, 7); g.fill() }
    if (k === 3 && i % 9 === 0) { const f = ['#d9d3c0', '#c9a21c', '#8f6aa5'][i % 3]; g.fillStyle = f; for (let j = 0; j < 8; j++) { g.beginPath(); g.ellipse(ex + 6 * cos(j * 0.8), ey + 6 * sin(j * 0.8), 4, 4, 0, 0, 7); g.fill() } }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4
  return map
}

// One tree of unit height: bent trunk, limbs and leaf cards with rounded shading.
function tree({ seed, cell, bark, crown: [cy, ry, rr], n, size, r = 0.016, hollow = 0.5, limbs = 6, tiers = 0 }) {
  const rand = random(seed), p = [], q = [], uv = [], rgb = [], idx = []
  const push = (a, b, c, d, s, t, k) => { p.push(a, b, c); q.push(...d); uv.push(s, t); rgb.push(k, k, k) }
  const bend = (y) => [0.02 * sin(y * 4 + seed), 0.02 * sin(y * 3 + seed * 2)]
  const limb = (from, to, r0, r1, rows) => {
    const base = p.length / 3
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= 6; j++) {
      const t = i / rows, a = (j / 6) * PI * 2, c = from(t), R = r0 + (r1 - r0) * t
      push(c[0] + R * cos(a), c[1], c[2] + R * sin(a), [cos(a), 0.1, sin(a)], 0.5 + (bark ? 0.25 : 0) + 0.25 * (j / 6), 0.5 * ((t * rows * 0.6) % 1.0001), 0.85)
      if (i && j) { const e = base + i * 7 + j; idx.push(e - 8, e - 1, e, e - 8, e, e - 7) }
    }
    void to
  }
  const top = cy + ry * 0.55
  limb((t) => { const y = t * top - 0.01; return [bend(y)[0], y, bend(y)[1]] }, 0, r, r * 0.35, 5)
  for (let i = 0; i < limbs; i++) {
    const a = i * 2.4 + seed, y = cy - ry * (0.75 - (i / limbs) * 1.1), b = bend(y)
    limb((t) => [b[0] + rr * 0.72 * t * cos(a), y + ry * 0.3 * t, b[1] + rr * 0.72 * t * sin(a)], 0, r * 0.45, r * 0.12, 2)
  }
  const [cu, cv] = cell, v = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3()
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + rand(), m = sqrt(1 - h * h), k = hollow + (1 - hollow) * rand()
    // Conifers narrow to the top; broadleaf crowns are lumpy ellipsoids.
    const w = tiers ? (0.25 + 0.75 * (0.5 - h / 2)) * 1.15 : 0.82 + 0.18 * sin(a * 3 + h * 4 + seed)
    const px = rr * k * m * w * cos(a), py = cy + ry * h * (tiers ? 1 : k), pz = rr * k * m * w * sin(a), s = size * (0.75 + 0.5 * rand())
    v.set(m * cos(a) + (rand() - 0.5) * 0.9, h * 0.7 + (rand() - 0.2) * 0.8, m * sin(a) + (rand() - 0.5) * 0.9).normalize()
    x.set(-v.z, 0, v.x).normalize(); if (!x.lengthSq()) x.set(1, 0, 0)
    y.crossVectors(v, x)
    const roll = rand() * 7, base = p.length / 3, shade = (0.42 + 0.58 * k) * (0.66 + 0.34 * h)
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const c = (e * cos(roll) - f * sin(roll)) * s, d = (e * sin(roll) + f * cos(roll)) * s
      const X = px + x.x * c + y.x * d, Y = py + x.y * c + y.y * d, Z = pz + x.z * c + y.z * d
      const N = [X / rr, ((Y - cy) / ry) * 0.9 + 0.35, Z / rr], l = Math.hypot(...N) || 1
      push(X, Y, Z, N.map((o) => o / l), (cu + (e + 1) / 2) / 2, (1 - cv + (f + 1) / 2) / 2, shade)
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const geo = new T.BufferGeometry()
  for (const [k, d, s] of [['position', p, 3], ['normal', q, 3], ['uv', uv, 2], ['color', rgb, 3]]) geo.setAttribute(k, new T.Float32BufferAttribute(d, s))
  geo.setIndex(idx)
  return geo
}
const species = [
  { seed: 3, cell: [0, 1], bark: 1, crown: [0.7, 0.28, 0.25], n: 66, size: 0.12, r: 0.017, limbs: 7 }, // Scots pine
  { seed: 5, cell: [0, 0], bark: 0, crown: [0.57, 0.41, 0.24], n: 78, size: 0.115, r: 0.014, limbs: 7 }, // birch
  { seed: 8, cell: [1, 0], bark: 1, crown: [0.54, 0.43, 0.42], n: 92, size: 0.16, r: 0.024, limbs: 8 }, // oak
  { seed: 11, cell: [0, 1], bark: 1, crown: [0.51, 0.48, 0.24], n: 96, size: 0.1, r: 0.016, limbs: 3, tiers: 1 }, // spruce
]
// Double-sided leaves keep the rounded normal instead of flipping it.
const leafy = (U, sway, o) => {
  const m = dress(new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.42, vertexColors: true, ...o }), U, sway), patch = m.onBeforeCompile
  m.onBeforeCompile = (s) => { patch(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;') }
  m.customProgramCacheKey = () => 'leafy' + sway
  return m
}
function scatter(parent, geo, material, items) {
  const mesh = new T.InstancedMesh(geo, material, items.length), o = new T.Object3D(), c = new T.Color()
  items.forEach(([x, z, h, a, w = 1, tint = 1, warm = 0], i) => {
    o.position.set(x, -0.03, z); o.rotation.y = a; o.scale.set(h * w, h, h * w); o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, c.setRGB(tint * (1 + warm), tint, tint * (1 - warm)))
  })
  mesh.frustumCulled = false
  mesh.layers.set(1)
  parent.add(mesh)
  return mesh
}
export function greenery(parent, base, trees, surface, verge) {
  const U = parent.material.uniforms, rand = random(2026)
  atlas ??= paintAtlas(); meadow ??= paintMeadow()
  const leaves = leafy(U, 0.055, { map: atlas })
  const kinds = species.map(() => []), bushes = [], blades = []
  trees.forEach(([x, z, h, a], i) => {
    // Woods grow in stands, not in alternating order.
    const s = 0.5 + 0.5 * sin(x * 0.021 + 1) * cos(z * 0.027), k = rand() < 0.25 ? Math.floor(rand() * 4) : s > 0.62 ? 0 : s > 0.45 ? 1 : s > 0.3 ? 2 : 3
    kinds[k].push([x, z, h * [1.55, 1.35, 1.25, 1.5][k], a, 0.92 + rand() * 0.3, 0.8 + 0.35 * rand(), 0.12 * (rand() - 0.35)])
    void i
    for (let j = 0; j < 3; j++) bushes.push([x + (rand() - 0.5) * 9, z + (rand() - 0.5) * 9, 1.1 + rand() * 2.1, rand() * 7, 1, 0.7 + rand() * 0.4, 0.1 * rand()])
  })
  const wood = kinds.map((list, k) => list.length && scatter(parent, tree(species[k]), leaves, list)).filter(Boolean)
  const shrub = tree({ seed: 21, cell: [1, 0], bark: 1, crown: [0.46, 0.5, 0.62], n: 34, size: 0.27, r: 0.02, limbs: 4 })
  for (const [x, z, spread] of verge) {
    const X = x + (rand() - 0.5) * spread, Z = z + (rand() - 0.5) * spread, kind = surface(X, Z)
    if (!kind || (kind === 1 && rand() > 0.16)) continue
    const clump = 0.5 + 0.5 * sin(X * 0.31 + 2 * sin(Z * 0.17)) * cos(Z * 0.27)
    if (kind === 2 && spread > 9 && rand() < 0.035) bushes.push([X, Z, 0.55 + rand() * 1.15, rand() * 7, 1, 0.8 + rand() * 0.4, 0.08 * rand()])
    else if (rand() < 0.6 + 0.6 * clump) blades.push([X, Z, (0.13 + 0.24 * rand() * (0.45 + clump)) * (kind === 1 ? 0.6 : 1), rand() * 7, 1.5 + rand(), 0.75 + 0.45 * rand(), 0.16 * (rand() - 0.3)])
  }
  // Tuft: three crossed cards, one of four plants each
  const p = [], q = [], uv = [], rgb = [], idx = []
  for (let k = 0; k < 3; k++) {
    const a = (k * PI) / 3, u = [0, 1, 3][k] / 4, b = p.length / 3
    for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(0.5 * s * cos(a), t, 0.5 * s * sin(a)); q.push(0, 1, 0); uv.push(u + ((s + 1) / 2) * 0.25, t); const c = 0.5 + 0.6 * t; rgb.push(c, c, c) }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  const tuft = new T.BufferGeometry()
  for (const [k, d, s] of [['position', p, 3], ['normal', q, 3], ['uv', uv, 2], ['color', rgb, 3]]) tuft.setAttribute(k, new T.Float32BufferAttribute(d, s))
  tuft.setIndex(idx)
  const grass = [scatter(parent, tuft, leafy(U, 0.09, { map: meadow }), blades), scatter(parent, shrub, leaves, bushes)]
  parent.userData.refreshForest = () => {
    const modern = U.modern.value, fx = U.fx.value, on = !!(modern && fx[15])
    for (const m of wood) m.visible = on
    for (const m of grass) m.visible = !!(modern && fx[16])
    parent.geometry.setDrawRange(0, on ? base : Infinity)
  }
  parent.userData.refreshForest()
}
