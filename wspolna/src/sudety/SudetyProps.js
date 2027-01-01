import * as T from '../../three.js'
import { bakeSigns, random } from './SudetyTextures.js'
import { ground, noise, tilt } from './SudetyRoad.js'

const { sin, cos, PI, abs, floor, max, min, hypot, atan2 } = Math

// Collects coloured solids into one geometry, so a whole 40 m of roadside
// furniture costs a single draw call.
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.at(0, 0, 0, 0) }
  at(x, y, z, a = 0) { this.x = x; this.y = y; this.z = z; this.s = sin(a); this.k = cos(a); return this }
  world([x, y, z]) { return [this.x + x * this.k + z * this.s, this.y + y, this.z - x * this.s + z * this.k] }
  face(points, color, glow = 0) {
    const w = points.map((q) => this.world(q)), [a, b, c] = w
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = 1 / (hypot(...n) || 1)
    for (let i = 1; i < w.length - 1; i++)
      for (const q of [w[0], w[i], w[i + 1]]) { this.p.push(...q); this.n.push(n[0] * l, n[1] * l, n[2] * l); this.c.push(...color); this.g.push(glow) }
  }
  box(x, y, z, w, h, d, color, glow = 0) {
    const a = x - w / 2, b = x + w / 2, e = y, f = y + h, r = z - d / 2, t = z + d / 2
    this.face([[a, e, t], [b, e, t], [b, f, t], [a, f, t]], color, glow)
    this.face([[b, e, r], [a, e, r], [a, f, r], [b, f, r]], color, glow)
    this.face([[b, e, t], [b, e, r], [b, f, r], [b, f, t]], color, glow)
    this.face([[a, e, r], [a, e, t], [a, f, t], [a, f, r]], color, glow)
    this.face([[a, f, t], [b, f, t], [b, f, r], [a, f, r]], color, glow)
  }
  tube(a, b, r0, r1, color, sides = 6) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), e = d.map((v) => v / l)
    const h = abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
    let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]]; const m = hypot(...u); u = u.map((v) => v / m)
    const w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]]
    const ring = (q, r, j) => { const t = (j / sides) * 2 * PI; return q.map((v, i) => v + (u[i] * cos(t) + w[i] * sin(t)) * r) }
    for (let j = 0; j < sides; j++) this.face([ring(a, r0, j), ring(a, r0, j + 1), ring(b, r1, j + 1), ring(b, r1, j)], color)
  }
  geometry() {
    const geo = new T.BufferGeometry()
    for (const [name, data, size] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['glow', this.g, 1]]) geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
    return geo
  }
}

const bend = (center, s) => (center(s + 9) - 2 * center(s) + center(s - 9)) / 81
const steel = [0.33, 0.35, 0.37], wood = [0.1, 0.075, 0.055], snow = [0.8, 0.84, 0.9]
export const house = (n) => {
  const h = noise(n * 5.77, 3.3)
  return n > 0 && n % 5 === 3 && h > 0.3 ? { s: n * 40 + 20, side: tilt(n * 40 + 20) > 0 ? 1 : -1, h } : null
}

export class SudetyProps {
  constructor(lighting) {
    this.signs = bakeSigns()
    this.material = lighting.dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }), {
      key: 'props', cap: 0.96, wrap: 0.1, retro: 0,
      vertexHead: 'attribute float glow;varying float vGlow;', vertex: 'vGlow=glow;',
      head: 'varying float vGlow;\n',
      // glow 1 and above: lit windows and lamps. Negative: reflective sheeting.
      surface: `if(uBare>.5&&distance(vColor,vec3(.8,.84,.9))<.02)discard;
 float grain=sNoise(vec2(sW.x+sW.z,sW.y*7.)*3.);diffuseColor.rgb*=.8+.4*grain;
 if(vGlow>0.)totalEmissiveRadiance+=vColor*vGlow*(.82+.18*sin(uTime*.7+floor(sW.z)));
 vec3 pe=normalize(cameraPosition-sW);
 if(vGlow<0.)for(int i=0;i<2;i++){vec3 l;float e=beam(i,sW,l);totalEmissiveRadiance+=uLampC*(e+.0000022*uLampOn[i])*vColor*-vGlow*pow(max(0.,dot(l,pe)),26.);}
`,
    })
    this.board = lighting.dress(new T.MeshStandardMaterial({ map: this.signs, alphaTest: 0.5, roughness: 0.4 }), { key: 'sign', retro: 0.55, cap: 0, surface: `
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),smoothstep(.6,.75,sNoise(vMapUv*vec2(34.,20.))*.62+fract(vMapUv.y*2.)*.38)*(1.-uBare));\n` })
    this.back = new T.MeshStandardMaterial({ color: 0x70757a, roughness: 0.6 })
    this.solid = new T.MeshDepthMaterial({ side: T.DoubleSide })
  }

  build(n, center, posts, trees) {
    const kit = new Kit(), lights = [], signs = [], rand = random(n * 131 + 7), from = n * 40
    // U-1a posts stand exactly where the game placed its obstacles.
    for (const { x, z } of posts) {
      const s = -z, right = x > center(s), y = 0.02
      kit.at(x, y, z, -atan2(center(s + 1) - center(s - 1), 2) + (noise(s, 4) - 0.5) * 0.12)
      kit.box(0, 0, 0, 0.12, 1.02, 0.045, [0.78, 0.79, 0.78])
      kit.face([[-0.061, 0.72, 0.024], [0.061, 0.78, 0.024], [0.061, 1, 0.024], [-0.061, 0.94, 0.024]], [0.014, 0.014, 0.016])
      kit.face([[-0.028, 0.775, 0.026], [0.028, 0.79, 0.026], [0.028, 0.935, 0.026], [-0.028, 0.92, 0.026]], right ? [1, 0.05, 0.02] : [0.95, 0.95, 0.9], right ? -6 : -4)
      kit.box(0, 1.02, 0, 0.13, 0.05 + 0.05 * noise(s, 8), 0.07, snow)
    }
    // Guard rail on the falling side, half buried in ploughed snow.
    for (const side of [-1, 1]) {
      const profile = [[0, -0.155], [-0.045, -0.12], [-0.045, -0.05], [0.02, -0.012], [0.02, 0.012], [-0.045, 0.05], [-0.045, 0.12], [0, 0.155]]
      const on = (s) => tilt(s) * side < -0.2 && noise(floor(s / 80), side + 9) > 0.12
      const at = (s) => { const u = side * 6.35; return [center(s) + u, ground(s, u) + 0.55 + 0.04 * sin(s * 0.7), -s] }
      kit.at(0, 0, 0)
      for (let s = from; s < from + 40; s += 2) {
        if (!on(s)) continue
        const a = at(s), b = at(s + 2)
        for (let i = 0; i < profile.length - 1; i++) {
          const [o, h] = profile[i], [q, k] = profile[i + 1]
          const f = [[a[0] + o * side, a[1] + h, a[2]], [b[0] + o * side, b[1] + h, b[2]], [b[0] + q * side, b[1] + k, b[2]], [a[0] + q * side, a[1] + k, a[2]]]
          kit.face(side > 0 ? f : f.reverse(), steel)
        }
        kit.face([[a[0] - 0.05, a[1] + 0.158, a[2]], [a[0] + 0.06, a[1] + 0.158, a[2]], [b[0] + 0.06, b[1] + 0.158, b[2]], [b[0] - 0.05, b[1] + 0.158, b[2]]].reverse(), snow)
        if (s % 4 === 0) {
          kit.at(a[0] + side * 0.1, a[1] - 0.85, a[2]).box(0, 0, 0, 0.1, 1, 0.06, steel)
          if (s % 12 === 0) kit.at(a[0] - side * 0.052, a[1], a[2]).box(0, -0.035, 0, 0.012, 0.07, 0.09, [1, 0.32, 0.03], -4)
          kit.at(0, 0, 0)
        }
      }
    }
    const post = (s, u, cell, size, high = 1.55) => {
      const x = center(s) + u, y = ground(s, u), a = -Math.atan((center(s + 1) - center(s - 1)) / 2) + (rand() - 0.5) * 0.09
      kit.at(0, 0, 0).tube([x, y - 0.1, -s - 0.04], [x, y + high + size * 0.96, -s - 0.04], 0.032, 0.032, steel)
      kit.at(x, y + high + size * 0.985, -s, a).box(0, 0, 0, size * (cell < 5 ? 0.16 : 0.5), 0.05, 0.07, snow)
      signs.push([x, y + high, -s, a, cell, size])
    }
    // Bend warnings and chevrons follow the real curvature of the road.
    for (let s = from; s < from + 40; s += 8) {
      const k = bend(center, s)
      if (abs(k) > 0.0098) post(s, k > 0 ? -6.9 : 6.9, k > 0 ? 6 : 6, 0.62, 0.75), (signs.at(-1)[6] = k < 0)
    }
    const ahead = bend(center, from + 95), next = bend(center, from + 55)
    if (abs(ahead) > 0.0105 && abs(next) < 0.0105) post(from + 11, 6.7, ahead > 0 ? 0 : 1, 0.95)
    else if (rand() < 0.2) post(from + 23, 6.7, [2, 3, 4, 5][floor(rand() * 4)], 0.9)
    if (n === 2) post(from + 8, 6.9, 7, 1.15, 1.35)

    // A line of wooden poles crosses the forest beside the road.
    const poleAt = (m) => {
      let best = null
      for (let j = 0; j < 9; j++) {
        const s = m * 40 + 4 + j * 4, u = -11.5 - 1.2 * (j % 3), x = center(s) + u
        const free = min(9, ...trees.map(([a, b]) => hypot(a - x, b + s)))
        if (!best || free > best[0]) best = [free, x, ground(s, u), -s]
      }
      return best.slice(1)
    }
    const a = poleAt(n), b = [center(from + 60) - 12, ground(from + 60, -12), -from - 60]
    this.poles ||= new Map()
    this.poles.set(n, a)
    const c = this.poles.get(n - 1)
    kit.at(0, 0, 0).tube([a[0], a[1] - 0.3, a[2]], [a[0], a[1] + 8.2, a[2]], 0.15, 0.1, wood)
    kit.at(a[0], a[1] + 7.6, a[2]).box(0, 0, 0, 1.7, 0.1, 0.1, wood)
    for (const x of [-0.75, 0, 0.75]) kit.box(x, 0.1, 0, 0.07, 0.15, 0.07, [0.5, 0.45, 0.38])
    if (c) {
      kit.at(0, 0, 0)
      for (const x of [-0.75, 0, 0.75])
        for (let i = 0; i < 8; i++) {
          const q = (t) => [a[0] + (c[0] - a[0]) * t + x, a[1] + 7.86 + (c[1] - a[1]) * t - 3.6 * t * (1 - t), a[2] + (c[2] - a[2]) * t]
          kit.tube(q(i / 8), q((i + 1) / 8), 0.014, 0.014, [0.05, 0.05, 0.055], 3)
        }
    }

    const lamp = (s, u, power) => {
      const x = center(s) + u, y = ground(s, u), k = u > 0 ? -1 : 1
      kit.at(0, 0, 0).tube([x, y - 0.2, -s], [x, y + 6.4, -s], 0.075, 0.05, steel, 7)
      kit.tube([x, y + 6.35, -s], [x + k * 1.5, y + 6.75, -s], 0.04, 0.035, steel, 5)
      kit.at(x + k * 1.75, y + 6.66, -s).box(0, 0, 0, 0.62, 0.1, 0.24, steel)
      kit.box(0, -0.035, 0, 0.44, 0.03, 0.18, [1, 0.56, 0.2], 26)
      kit.box(0, 0.1, 0, 0.64, 0.09, 0.26, snow)
      lights.push({ x: x + k * 1.75, y: y + 6.55, z: -s, color: [1, 0.5, 0.17], power })
    }
    const home = house(n)
    if (home) this.cottage(kit, center, home, lights, lamp)
    else if (n > 1 && n % 9 === 0) lamp(from + 14, 7.4, 62)

    const group = new T.Group(), mesh = new T.Mesh(kit.geometry(), this.material)
    mesh.layers.enable(2)
    mesh.userData.depth = this.solid
    group.add(mesh)
    if (signs.length) {
      const p = [], uv = [], nn = [], put = (list, u) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...list[i]); uv.push(...u[i]) } }
      for (const [x, y, z, r, cell, size, flip] of signs) {
        const cx = cell % 4, cy = floor(cell / 4), w = size / 2, e = 0.002
        const u0 = cx / 4 + e, u1 = (cx + 1) / 4 - e, v0 = 1 - (cy + 1) / 2 + e, v1 = 1 - cy / 2 - e
        const quad = [[-w, 0], [w, 0], [w, size], [-w, size]].map(([q, h]) => [x + q * cos(r), y + h, z - q * sin(r) + 0.012])
        put(quad, [[flip ? u1 : u0, v0], [flip ? u0 : u1, v0], [flip ? u0 : u1, v1], [flip ? u1 : u0, v1]])
        for (let i = 0; i < 6; i++) nn.push(sin(r), 0, cos(r))
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nn, 3))
      group.add(new T.Mesh(geo, this.board))
    }
    return { group, caster: mesh, lights }
  }

  // Mountain cottage: rendered stone ground floor, log upper floor, steep roof.
  cottage(kit, center, { s, side, h }, lights, lamp) {
    const u = side * 24, y = ground(s, u) - 0.35, x = center(s) + u, a = side > 0 ? -PI / 2 : PI / 2
    kit.at(x, y, -s, a + (h - 0.6) * 0.5)
    const stone = [0.26, 0.245, 0.23], log = [0.115, 0.07, 0.042], trim = [0.5, 0.47, 0.42], W = 9.4, D = 7, E = 2.7
    kit.box(0, -2.5, 0, W, E + 2.5, D, stone)
    for (let i = 0; i < 6; i++) { kit.box(0, E + i * 0.3, 0, W + 0.12, 0.27, D + 0.12, log.map((c) => c * (0.8 + 0.4 * noise(i, h * 9)))); kit.box(0, E + i * 0.3 + 0.27, 0, W + 0.02, 0.03, D + 0.02, [0.3, 0.27, 0.22]) }
    const top = E + 1.8, ridge = top + 3.7, o = D / 2 + 0.75, e = W / 2 + 0.7
    for (const q of [-1, 1]) {
      const g = [[q * W / 2, top, D / 2], [q * W / 2, top, -D / 2], [q * W / 2, ridge - 0.1, 0]]
      kit.face(q > 0 ? g : g.reverse(), log)
      const slab = (lift, w, c) => {
        const f = [[-w, top - 0.55 + lift, q * o], [w, top - 0.55 + lift, q * o], [w, ridge + lift, 0], [-w, ridge + lift, 0]]
        kit.face(q > 0 ? f : f.reverse(), c)
      }
      slab(0, e, [0.05, 0.045, 0.045]); slab(0.34, e - 0.04, snow)
      const rim = [[-e, top - 0.55, q * o], [e, top - 0.55, q * o], [e, top - 0.21, q * o], [-e, top - 0.21, q * o]]
      kit.face(q > 0 ? rim : rim.reverse(), snow)
      for (const t of [-1, 1]) {
        const f = [[t * e, top - 0.55, q * o], [t * e, ridge, 0], [t * e, ridge + 0.34, 0], [t * e, top - 0.21, q * o]]
        kit.face(t * q > 0 ? f.reverse() : f, snow)
      }
    }
    kit.box(1.9, ridge - 1.6, 0.9, 0.7, 2.4, 0.7, [0.2, 0.1, 0.075]); kit.box(1.9, ridge + 0.8, 0.9, 0.8, 0.16, 0.8, snow)
    // Only some of the windows are lit at this hour.
    const pane = (px, py, w, hh, lit) => {
      const z = D / 2 + 0.08
      kit.box(px, py - 0.08, z, w + 0.2, hh + 0.16, 0.05, trim)
      kit.box(px, py, z + 0.03, w, hh, 0.02, lit ? [1, 0.52, 0.2] : [0.01, 0.013, 0.018], lit * 2.6)
      kit.box(px, py, z + 0.045, 0.06, hh, 0.02, trim); kit.box(px, py + hh * 0.5, z + 0.045, w, 0.05, 0.02, trim)
      kit.box(px, py - 0.13, z + 0.08, w + 0.28, 0.07, 0.16, snow)
    }
    pane(-2.9, 0.95, 1.1, 1.25, 1); pane(-0.6, 0.95, 1.1, 1.25, h > 0.55 ? 0.55 : 0); pane(3.2, 0.95, 0.9, 1.25, 0)
    pane(-1.9, E + 0.55, 0.9, 1, 0); pane(1.9, E + 0.55, 0.9, 1, h > 0.45 ? 0.8 : 0)
    kit.box(1.5, -0.1, D / 2 + 0.05, 1.05, 2.1, 0.1, [0.09, 0.05, 0.03])
    kit.box(1.5, 2.35, D / 2 + 0.55, 1.9, 0.12, 1.2, log); kit.box(1.5, 2.47, D / 2 + 0.55, 1.95, 0.2, 1.25, snow)
    for (let i = 0; i < 9; i++) kit.box(-W / 2 - 0.4 - (i % 3) * 0.02, 0.1 + i * 0.13, 1, 0.5, 0.12, 2.6, [0.16 + 0.05 * (i % 2), 0.1, 0.06])
    const [lx, ly, lz] = kit.world([-1.8, 1.6, D / 2 + 1.5])
    lights.push({ x: lx, y: ly, z: lz, color: [1, 0.5, 0.2], power: 15 })
    lights.smoke = kit.world([1.9, ridge + 1.1, 0.9])
    lamp(s - 6, side * 7.6, 74)
  }

  dispose() {
    for (const r of [this.material, this.board, this.back, this.solid, this.signs]) r.dispose()
  }
}
