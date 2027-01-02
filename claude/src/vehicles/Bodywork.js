import * as T from '../../three.js'
import { Sculptor, outline, curve, mix, clamp, smooth, ring } from './Sculpt.js'
import { specFor } from './BodySpecs.js'
import { dressWheels } from './Wheels.js'
import { carFinish, hotLit } from './Finish.js'
import { teamKit, policeKit, taxiKit } from './Liveries.js'

// Remastered bodywork. Same wheel centres, overall length and lamp positions as
// the driving model; only what the eye sees is new.
const { abs, sin, cos, PI, min, max, hypot, acos, sign, sqrt } = Math
const AXLES = [-1.33, 1.37], HUB = 0.326, ARCH = 0.372, TOP = 0.93

// Rows shared by the whole skin; the close pairs hold the creases.
const ROWS = [0.17, 0.185, 0.2, 0.215, 0.235, 0.26, 0.29, 0.32, 0.36, 0.4, 0.44, 0.47, 0.49, 0.505, 0.52, 0.53, 0.54, 0.56, 0.6, 0.64, 0.68, 0.72, 0.75, 0.764, 0.77, 0.776, 0.784, 0.8, 0.83, 0.86, 0.88, 0.895, 0.905, 0.912, 0.918, 0.924, TOP]

export function remaster(ctx) {
  const { model, body, windows, paint, glass, rubber, silver, sticker, rear, wheels, lamps, interior } = ctx
  const spec = specFor(model)
  if (!spec) return false
  const plate = body.children.find((o) => o.material.map && o !== sticker && o.position.y < 0.65 && o.position.z > rear)
  for (const group of [body, windows, ctx.lights]) for (const part of [...group.children]) {
    if (part === plate || part === sticker) continue
    group.remove(part); part.geometry.dispose(); part.material.map?.dispose()
  }
  const std = (color, metalness, roughness, more) => new T.MeshStandardMaterial({ color, metalness, roughness, ...more })
  const trim = std(0x1a1b1d, 0, 0.62), gloss = std(0x07080a, 0.1, 0.16), gap = std(0x020203, 0, 1), chrome = std(0xdfe3e6, 1, 0.09)
  const bowl = std(0x6f747a, 0.9, 0.3), under = std(0x0b0b0c, 0.1, 0.9)
  const lens = new T.MeshPhysicalMaterial({ color: 0xf4f8fa, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.13, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 })
  lens.userData.window = true
  const jewel = (c, e = 0.07) => new T.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: e, metalness: 0.05, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 })
  const ruby = jewel(0x8d0710), crystal = () => Object.assign(jewel(0x8d979b, 0.02), { metalness: 0.35, roughness: 0.38 }), ice = crystal()
  // A pair of indicator lenses, lit from inside one side at a time.
  const pair = (make) => {
    const right = make(), left = (right.left = make())
    ctx.signals?.[0].push(left); ctx.signals?.[1].push(right)
    right.spots = ctx.spots
    return right
  }
  const amber = pair(() => jewel(0xd2640a)), clear = pair(crystal)
  const head = lamps?.white ?? jewel(0xf1f6f8, 0.2), red = lamps?.red ?? jewel(0xb20a12, 0.12), back = lamps?.reverse ?? ice
  paint.userData.enamel = true
  glass.userData.window = true
  carFinish(paint)
  glass.color.set(0x0b1013); glass.metalness = 0; glass.roughness = 0.03; glass.opacity = 0.56; glass.envMapIntensity = 1.25; glass.depthWrite = false
  for (const m of [trim, gloss, chrome, under]) hotLit(m)
  for (const m of [paint, glass, under, trim]) m.side = T.DoubleSide

  // Two-tone cars: pillars and roof carry their own colour.
  const top = spec.top ? paint.clone() : paint
  if (spec.top) { top.color.set(model.police ? 0xf1f3f5 : 0x0a0b0d); top.userData.enamel = true; carFinish(top); top.side = T.DoubleSide }
  const S = new Sculptor((m) => (m === glass || m === lens ? windows : body))
  const { W, shoulder, F, R, side, green, crown } = spec
  const O = outline({ W, front: spec.front, rear, Lf: spec.Lf, Lr: spec.Lr, nf: spec.nf, nr: spec.nr })
  const low = spec.low, total = O.total
  const toY = (z, n) => (n <= 0.6 ? n : 0.6 + ((n - 0.6) / (TOP - 0.6)) * (shoulder(z) - 0.6))
  const toN = (z, y) => (y <= 0.6 ? y : 0.6 + ((y - 0.6) / (shoulder(z) - 0.6)) * (TOP - 0.6))
  // The painted skin: s runs along the outline, n up the panel.
  function B(s, n, off = 0, arch = false, open = false) {
    const [x, z, a, b] = O.at(s)
    let y = open ? toY(z, n) : max(toY(z, n), low(z))
    const c = z < 0 ? AXLES[0] : AXLES[1], dz = abs(z - c)
    if (arch && dz < ARCH + 1e-6) y = max(y, HUB + sqrt(max(0, ARCH * ARCH - dz * dz)))
    n = toN(z, y)
    const f = b < 0 ? b * b : 0, r = b > 0 ? b * b : 0
    const d = hypot(dz, y - HUB)
    const flare = spec.flare * Math.exp(-(((d - ARCH) / 0.055) ** 2)) * a * a
    const o = f * F(n) + r * R(n) + a * a * side(n) + flare + off
    return [x + a * o, y, z + b * o]
  }
  const Z = (z, n, off) => B(O.byZ(z), n, off)
  const edge = (s) => B(s, TOP)

  // Height of the skin's top edge at a given z, so the bonnet meets it exactly.
  const rim = (() => {
    const k = []
    for (let i = 0; i <= 160; i++) { const [, y, z] = edge((i / 160) * total); if (!k.length || z > k.at(-1)[0] + 0.002) k.push([z, y]) }
    return curve(k)
  })()

  // ── Skin ──
  const holes = [], front = spec.lampFront, tail = spec.lampRear
  const hole = (a, b, c, d) => holes.push([a, b, c, d])
  for (const q of front.holes) hole(...q)
  for (const [a, b, c, d] of tail.holes) hole(total - b, total - a, c, d)
  for (const q of spec.intakes) hole(...q)
  // Competition nose: no bumper skin ahead of the front wheels.
  const cut = spec.cut || 0, sCut = O.byZ(AXLES[0] - ARCH)
  if (cut) hole(0, sCut, ROWS[0], cut)
  {
    const cuts = [0, total, ...holes.flatMap((h) => [h[0], h[1]])]
    const cols = []
    const span = (a, b, step) => { const n = Math.ceil((b - a) / step); for (let i = 0; i < n; i++) cols.push([mix(a, b, i / n), false]) }
    const marks = []
    for (const c of AXLES) marks.push([O.byZ(c - ARCH), O.byZ(c + ARCH), c])
    const flat = (a, b) => { const l = [a, ...cuts.filter((v) => v > a + 1e-6 && v < b - 1e-6).sort((x, y) => x - y), b]; for (let i = 1; i < l.length; i++) span(l[i - 1], l[i], 0.028) }
    flat(0, marks[0][0]); cols.push([marks[0][0], false])
    marks.forEach(([a, b, c], k) => {
      for (let i = 0; i <= 44; i++) cols.push([O.byZ(c - ARCH * cos((PI * i) / 44)), true])
      flat(b, k ? total : marks[1][0]); cols.push([k ? total : marks[1][0], false])
    })
    const us = cols.map((c) => c[0])
    // Two columns share each end of an arch: one down to the sill, one on the lip.
    let call = 0
    const K = ROWS.length
    const inHole = (a, b, c, d) => holes.some((h) => a >= h[0] - 1e-6 && b <= h[1] + 1e-6 && c >= h[2] - 1e-6 && d <= h[3] + 1e-6)
    for (const m of [1, -1]) {
      call = 0
      S.patch(paint, 0, 0, (s, n) => {
        const q = B(s, n, 0, cols[Math.floor(call++ / K)][1])
        return [q[0] * m, q[1], q[2]]
      }, { us, vs: ROWS, skip: inHole, around: (s, n, q) => {
        const k = toN(O.at(s)[1], q[1])
        return (a, b) => { const r = B(s + a, k + b, 0, false, true); return [r[0] * m, r[1], r[2]] }
      } })
    }
  }
  // Rolled lips and dark liners of the wheel wells.
  for (const c of AXLES) {
    const from = cut && c < 0 ? Math.asin((cut - HUB) / ARCH) / PI : 0
    const lip = (u) => { const a = mix(from, 1, u) * PI; return [c - ARCH * cos(a), HUB + ARCH * sin(a)] }
    const at = (u) => { const [z, y] = lip(clamp(u)); return B(O.byZ(z), toN(z, y), 0) }
    S.both(paint, 44, 4, (u, v) => { const q = at(u), a = (v * PI) / 2; return [q[0] - 0.022 * (1 - cos(a)), q[1] - 0.007 * sin(a), q[2]] })
    S.both(under, 52, 3, (u, v) => {
      const t = (u * 52 - 4) / 44, [z, y] = lip(clamp(t)), q = at(t)
      const drop = t < 0 ? (from ? 0 : -t * 11 / 4) : t > 1 ? ((t - 1) * 11) / 4 : 0
      return [mix(q[0] - 0.021, 0.47, v), y - drop * 0.64 + 0.012 * v, z]
    })
    S.both(under, 24, 2, (u, v) => { const a = mix(from, 1, u) * PI; return [0.472, mix(HUB - 0.16, HUB + ARCH * sin(a) + 0.012, v), c - ARCH * cos(a)] })
  }
  S.patch(under, 20, 2, (u, v) => { const z = mix(cut ? -1.72 : spec.front + 0.12, rear - 0.12, u); return [(v * 2 - 1) * (abs(z - AXLES[0]) < 0.42 || abs(z - AXLES[1]) < 0.42 ? 0.48 : W - 0.09), low(z) + 0.004, z] }, { flip: false })

  // ── Glasshouse ──
  const G = green
  const plan = (p, t) => {
    const w = mix(G.w0, G.w1, t) + G.bow * sin(PI * clamp(t)) - 0.024 * max(0, (t - 0.88) / 0.12) ** 2
    const a = mix(G.a0, G.a1, t) - 0.034 * sin(PI * clamp(t)), b = mix(G.b0, G.b1, t) + G.back * sin(PI * clamp(t))
    const lf = mix(G.lf[0], G.lf[1], t), lr = mix(G.lr[0], G.lr[1], t)
    let x, z
    if (p < 1) { const q = (max(p, 0) * PI) / 2; x = w * sin(q) ** (2 / G.nf); z = a + lf - lf * max(0, cos(q)) ** (2 / G.nf) }
    else if (p <= 2) { x = w; z = mix(a + lf, b - lr, p - 1) }
    else { const q = (max(3 - p, 0) * PI) / 2; x = w * sin(q) ** (2 / G.nr); z = b - lr + lr * max(0, cos(q)) ** (2 / G.nr) }
    return [x, mix(shoulder(z) - 0.01, G.y(z), t), z]
  }
  const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3()
  function K(p, t, off = 0) {
    const q = plan(p, t)
    if (!off) return q
    const e = 0.003
    va.fromArray(plan(min(3, p + e), t)).sub(vc.fromArray(plan(max(0, p - e), t)))
    vb.fromArray(plan(p, t + e)).sub(vc.fromArray(plan(p, t - e)))
    va.cross(vb).normalize()
    if (va.x * q[0] + va.y * 0.6 + va.z * (q[2] - 0.4) < 0) va.negate()
    return [q[0] + va.x * off, q[1] + va.y * off, q[2] + va.z * off]
  }
  const sideP = (z, t) => { const a = mix(G.a0, G.a1, t) + mix(G.lf[0], G.lf[1], t), b = mix(G.b0, G.b1, t) - mix(G.lr[0], G.lr[1], t); return 1 + (z - a) / (b - a) }
  const T0 = 0.045, T1 = 0.955, IN = -0.006
  // Windscreen and tailgate glass
  const wsP = G.screen, rwP = G.tail
  S.patch(glass, 34, 16, (u, v) => { const k = u * 2 - 1, q = K(abs(k) * wsP, mix(T0, T1, v), IN); return [q[0] * sign(k), q[1], q[2]] })
  S.patch(glass, 30, 14, (u, v) => { const k = u * 2 - 1, q = K(3 - abs(k) * rwP, mix(G.rwBase, T1, v), IN); return [q[0] * sign(k), q[1], q[2]] })
  // Side windows between leaning posts; the outer ends may be curved.
  const panes = G.panes.map(([a, b]) => [(t) => (a === null ? G.door : sideP(a(t), t)), (t) => sideP(b(t), t)])
  for (const [a, b] of panes) {
    S.both(glass, 16, 12, (u, v) => { const t = mix(T0, T1 - 0.01, v); return K(mix(a(t), b(t), u), t, IN) })
    const loop = (u, off) => {
      const q = ((u % 1) + 1) % 1 * 4, i = Math.floor(q), f = q - i, r = 0.0
      const t = i === 0 ? T0 : i === 1 ? mix(T0, T1 - 0.01, f) : i === 2 ? T1 - 0.01 : mix(T1 - 0.01, T0, f)
      return K(i === 0 ? mix(a(t), b(t), f) : i === 1 ? b(t) : i === 2 ? mix(b(t), a(t), f) : a(t), t, off - 0.004 + r)
    }
    for (let i = 0; i < 4; i++) S.strip(trim, 20, (t, off) => loop(min(0.9999, (i + clamp(t)) / 4), off), i === 0 ? 0.026 : 0.017, { dome: 0.004, mirror: true })
  }
  // Painted posts and roof rails
  const paintPost = (a, b, m = top, n = 8, off = 0) => S.both(m, n, 18, (u, v) => K(mix(a(v), b(v), u), v, off))
  paintPost(() => wsP - 0.005, () => G.door + 0.004)
  const last = panes.at(-1)[1]
  paintPost((t) => last(t) - 0.004, () => 3 - rwP + 0.01, top, 18)
  for (let i = 1; i < panes.length; i++) paintPost((t) => panes[i - 1][1](t) - 0.003, (t) => panes[i][0](t) + 0.003, G.post, 4, 0.001)
  S.both(top, 72, 3, (u, v) => K(u * 3, mix(T1 - 0.014, 1, v)))
  S.both(trim, 40, 2, (u, v) => K(mix(G.door, 2.05, u), mix(-0.005, T0 + 0.006, v)))
  for (const [p, t0, t1] of [[wsP, 0, 1], [3 - rwP, G.rwBase, 1]]) S.strip(gap, 24, (u, off) => K(p, mix(t0, t1, u), off), 0.007, { mirror: true })
  // Glass surrounds: black ceramic edge and rubber
  const band = (from, to, t, w) => S.strip(gloss, 36, (u, off) => { const k = mix(-1, 1, u), p = from ? 3 - abs(k) * to : abs(k) * to, q = K(p, t, off - 0.004); return [q[0] * sign(k || 1), q[1], q[2]] }, w)
  band(0, wsP, T0 + 0.02, 0.05); band(0, wsP, T1 - 0.012, 0.035); band(1, rwP, G.rwBase + 0.025, 0.045); band(1, rwP, T1 - 0.015, 0.035)
  for (const [f, w] of [[(t, o) => K(wsP - 0.012, mix(T0, T1, t), o - 0.004), 0.03], [(t, o) => K(3 - rwP + 0.012, mix(G.rwBase, T1, t), o - 0.004), 0.03]]) S.strip(gloss, 20, f, w, { mirror: true })
  // Tailgate below the glass
  if (G.rwBase > 0.02) S.patch(paint, 44, 3, (u, v) => { const k = u * 2 - 1, q = K(3 - abs(k) * rwP, mix(-0.005, G.rwBase + 0.004, v)); return [q[0] * sign(k), q[1], q[2]] })
  // Roof
  const roofY = (k, z) => {
    const g = (q) => 1 - (1 - clamp(q)) ** 2.5
    return G.y(z) + G.crown * (1 - abs(k) ** 2.7) * g((z - G.a1) / 0.62) * g((G.b1 - z) / 0.62)
  }
  S.patch(top, 60, 24, (u, v) => { const q = K(u * 3, 1), k = v * 2 - 1; return [q[0] * k, roofY(k, q[2]), q[2]] }, { core: [0, 0.2], us: [...Array(61).keys()].map((i) => { const u = i / 60; return u }) })
  S.strip(gap, 36, (t, off) => { const q = K(mix(wsP, 3 - rwP, t), 1), z = q[2]; return [q[0] * 0.93, roofY(0.93, z) + off, z] }, 0.011, { mirror: true })

  // ── Bonnet, belt and deck ──
  const cowl = (k) => min(spec.cowl, plan((acos(clamp((1 - min(k, 0.96) ** G.nf) ** (1 / G.nf)) ** (G.nf / 2)) * 2) / PI, 0)[2] - 0.05)
  const sc = O.byZ(spec.cowl)
  const hoodY = (k, z) => {
    const t = clamp((z - spec.front) / (spec.cowl - spec.front)), kc = mix(...spec.crease, t)
    return rim(z) + crown(z) * (1 - abs(k) ** 2.4) + spec.bulge * smooth(0.03, 0.3, t) * (1 - smooth(kc - 0.035, kc + 0.05, abs(k)))
  }
  const hood = (s, k) => {
    const [x, , z] = edge(s), b = smooth(spec.front + 0.35, spec.cowl, z), zz = z - b * (spec.cowl - cowl(abs(k)))
    return [x * k, hoodY(k, zz), zz]
  }
  const hs = [...Array(12).keys()].map((i) => (i / 12) * 0.72 * W), h1 = hs.at(-1)
  for (let i = 1; i <= 46; i++) hs.push(mix(h1, sc, i / 46))
  S.patch(paint, 0, 0, (s, v) => hood(s, v * 2 - 1), { us: hs, vs: [...Array(45).keys()].map((i) => i / 44) })
  // Shut lines of the bonnet, scuttle panel with its grille, wipers
  S.strip(gap, 60, (t, off) => { const q = hood(mix(O.byZ(spec.front + 0.13), sc, t), spec.shut); return [q[0], q[1] + off, q[2]] }, 0.0065, { mirror: true })
  S.patch(trim, 40, 5, (u, v) => {
    const k = u * 2 - 1, e = hood(sc, k * 0.985), g = K((acos(clamp((1 - min(abs(k), 0.955) ** G.nf) ** (1 / G.nf)) ** (G.nf / 2)) * 2) / PI, T0)
    return [mix(e[0], g[0] * sign(k), v), mix(e[1], g[1] + 0.002, v) - 0.016 * sin(PI * clamp(v)), mix(e[2], g[2], v)]
  })
  const wiper = (x0, x1, p1) => {
    const a = K(asinP(abs(x0) / G.w0, G.nf), 0.05, 0.02), b = K(asinP(abs(x1) / G.w0, G.nf), p1, 0.022)
    a[0] = x0; b[0] = x1
    S.tube(trim, [a, [mix(x0, x1, 0.5), mix(a[1], b[1], 0.5) + 0.012, mix(a[2], b[2], 0.5) - 0.012], b], 0.0065, { n: 12 })
    const blade = [-1, -0.5, 0, 0.5, 1].map((t) => { const x = x1 + t * 0.27, q = K(asinP(abs(x) / G.w0, G.nf), clamp(p1 + t * 0.035, 0.05, 1), 0.007); return [x, q[1], q[2]] })
    S.tube(gap, blade, 0.0065, { n: 16, sides: 5 })
  }
  wiper(-0.5, -0.24, 0.1); wiper(0.08, 0.36, 0.1)
  // Belt and rear deck: from the edge of the skin to the foot of the glass
  const foot = (s) => {
    const [x, , z] = edge(s), end = G.b0 - G.lr[0]
    if (z > end) return 3 - (Math.asin(clamp(x / G.w0) ** (G.nr / 2)) * 2) / PI
    const a = G.a0 + G.lf[0]
    return z < a ? (acos(clamp((a - z) / G.lf[0]) ** (G.nf / 2)) * 2) / PI : 1 + (z - a) / (end - a)
  }
  const s0 = O.byZ(spec.cowl - 0.07)
  const belt = (s, v) => {
    const e = edge(s), q = K(foot(s), 0.004), h = spec.deck ? spec.deck(v, e[2]) : 0
    return [mix(e[0], q[0], v), mix(e[1], q[1], v) + h, mix(e[2], q[2], v)]
  }
  S.both(paint, 80, spec.deck ? 14 : 3, (u, v) => belt(mix(s0, total, u), v))

  // ── Shut lines, handles, trims ──
  const doorN = (t) => mix(0.2, TOP, t)
  for (const [z, lean] of spec.doors) S.strip(gap, 26, (t, off) => Z(z + lean * sin((t * PI) / 2), doorN(t), off), 0.0065, { mirror: true })
  S.strip(gap, 40, (t, off) => Z(mix(spec.doors[0][0], spec.doors.at(-1)[0], t), 0.2, off), 0.006, { mirror: true })
  const bump = spec.bumperLine
  if (!cut) S.strip(gap, 34, (t, off) => B(mix(O.byZ(AXLES[0] - ARCH), O.byZ(spec.front + 0.16), t), bump, off), 0.007, { mirror: true })
  S.strip(gap, 34, (t, off) => B(mix(O.byZ(AXLES[1] + ARCH), total, t), bump, off), 0.007, { mirror: true })
  if (spec.gateSide) S.strip(gap, 12, (t, off) => B(total - spec.gateSide, mix(bump, TOP, t), off), 0.0065, { mirror: true })
  for (const z of spec.handles) {
    const on = (a, b, off) => Z(z + a * 0.088, 0.74 + b * 0.028, off)
    S.plate(gap, on, { n: 3.4, off: 0.0008, dome: -0.0002, mirror: true })
    S.strip(model.golf || spec.bodyHandles ? paint : trim, 14, (t, off) => Z(z + mix(-0.076, 0.076, t), 0.748, off), 0.024, { lift: 0.006, dome: 0.014, mirror: true })
    S.plate(chrome, (a, b, off) => Z(z + 0.118 + a * 0.009, 0.74 + b * 0.009, off), { n: 2, off: 0.002, rings: 2, seg: 12, mirror: true })
  }
  // Fuel flap on the right, repeater lamps, protective strips
  const flap = ring(3.2, (a, b) => [1.46 + a * 0.085, 0.79 + b * 0.075], 40)
  S.strip(gap, 40, (t, off) => { const q = (((t % 1) + 1) % 1) * 40, i = Math.floor(q) % 40, f = q - Math.floor(q), a = flap[i], b = flap[(i + 1) % 40]; return Z(mix(a[0], b[0], f), mix(a[1], b[1], f), off) }, 0.005)
  S.plate(amber, (a, b, off) => Z(-0.9 + a * 0.034, 0.685 + b * 0.017, off), { n: 4, off: 0.003, dome: 0.005, mirror: true })
  for (const [a, b] of model.police ? [] : spec.strips) S.strip(spec.stripPaint ? paint : trim, 26, (t, off) => Z(mix(a, b, t), 0.505, off), 0.046, { lift: 0, dome: 0.011, mirror: true })
  // Rubber line of the bumpers, wrapping round to the wheels
  if (spec.bumperTrim) {
    S.strip(trim, 90, (t, off) => { const s = mix(-1, 1, t) * (O.byZ(AXLES[0] - ARCH) - 0.03), q = B(abs(s), spec.bumperTrim, off); return [q[0] * sign(s || 1), q[1], q[2]] }, 0.05, { lift: -0.002, dome: 0.012 })
    S.strip(trim, 90, (t, off) => { const s = mix(1, -1, t) * (total - O.byZ(AXLES[1] + ARCH) - 0.03), q = B(total - abs(s), spec.bumperTrim, off); return [q[0] * sign(s || 1), q[1], q[2]] }, 0.05, { lift: -0.002, dome: 0.012 })
  }
  // Chin spoiler and rear apron in raw plastic
  if (!cut) S.strip(trim, 70, (t, off) => { const s = mix(-1, 1, t) * 0.98, q = B(abs(s), 0.196, off); return [q[0] * sign(s || 1), q[1] - 0.004, q[2]] }, 0.034, { lift: 0.004, dome: 0.012 })
  for (const s of [1, -1]) {
    // Mirrors: shell, glass and stalk
    const x = s * (W + 0.075), y = shoulder(-0.6) + 0.115, z = -0.655, g = new T.SphereGeometry(1, 30, 20), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      let a = p.getX(i), b = p.getY(i), c = p.getZ(i)
      const k = 1 / (abs(a) ** 3 + abs(b) ** 3 + abs(c) ** 3) ** (1 / 3)
      a *= k; b *= k; c *= k
      c = c > 0 ? c * 0.24 : c
      p.setXYZ(i, a * (0.106 - 0.012 * b) * s, b * 0.066 * (1 - 0.13 * a), c * 0.088 - 0.02 * a)
    }
    g.computeVertexNormals()
    if (s < 0) { const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a) } g.computeVertexNormals() }
    g.translate(x, y, z); S.add(g, spec.mirrorPaint ? paint : trim)
    S.place(chrome, new T.CircleGeometry(1, 28).scale(0.088, 0.05, 1), [x - s * 0.003, y, z + 0.0235], [-s * 0.16, 0, 1])
    S.block(trim, s * (W - 0.045), shoulder(-0.6) + 0.07, z + 0.012, 0.09, 0.05, 0.07, 0.02)
  }
  front.build({ S, B, O, spec, model, mats: { paint, trim, gloss, gap, chrome, bowl, lens, ruby, amber, clear, pair, ice, head, red, back, under } })
  tail.build({ S, B: (s, n, off) => B(total - s, n, off), O, spec, model, rear, mats: { paint, trim, gloss, gap, chrome, bowl, lens, ruby, amber, ice, head, red, back, under } })
  for (const [a, b, c, d, kind] of spec.intakes) {
    // Recessed duct with a mesh, seen through the bumper opening
    const deep = kind === 'grille' ? -0.05 : -0.07
    const on = (s, n, off) => { const q = B(abs(s), n, off); return [q[0] * (s < 0 ? -1 : 1), q[1], q[2]] }
    for (const m of a === 0 ? [0] : [1, -1]) {
      const l = m ? min(a * m, b * m) : -b, r = m ? max(a * m, b * m) : b
      S.patch(under, 20, 2, (u, v) => on(mix(l, r, u), mix(c, d, v), deep), { core: [0, 0.3] })
      for (const n of [c, d]) S.patch(trim, 24, 2, (u, v) => on(mix(l, r, u), n, mix(0.002, deep, v)), { flip: n === d })
      for (const e of [l, r]) if (m || e) S.patch(trim, 4, 2, (u, v) => on(e, mix(c, d, u), mix(0.002, deep, v)))
      const bars = Math.round((d - c) / 0.021)
      for (let i = 1; i < bars; i++) S.strip(trim, 24, (t, off) => on(mix(l, r, t), mix(c, d, i / bars), off - 0.02), 0.007, { dome: 0.004 })
      const posts = Math.round((r - l) / 0.13)
      for (let i = 1; i < posts; i++) S.strip(trim, 4, (t, off) => on(mix(l, r, i / posts), mix(c, d, t), off - 0.024), 0.007, { dome: 0.003 })
    }
  }
  // Number plate in its frame, screen lettering moulded to the glass
  {
    const n = spec.plate, q = B(total, n, 0.012), e = B(total, n + 0.05, 0.012), tilt = Math.atan2(e[2] - q[2], e[1] - q[1])
    plate.position.set(0, q[1], q[2] + 0.009); plate.rotation.x = tilt
    S.block(trim, 0, q[1], q[2] - 0.003, 0.672, 0.158, 0.018, 0.008, [tilt, 0, 0])
    for (const s of [1, -1]) S.block(lamps ? lamps.reverse : ice, s * 0.13, q[1] + 0.094, q[2] + 0.004, 0.05, 0.012, 0.018, 0.004)
    const w = sticker.geometry.parameters.width, h = sticker.geometry.parameters.height, t = G.sticker - 0.14
    const y0 = plan(3, 0)[1], y1 = plan(3, 1)[1], z0 = plan(3, 0)[2], z1 = plan(3, 1)[2], len = hypot(y1 - y0, z1 - z0)
    const g = new T.PlaneGeometry(w, h, 24, 2), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), v = t + p.getY(i) / len, wide = plan(2, v)[0], a = K(3 - (Math.asin(clamp(abs(x) / wide) ** (G.nr / 2)) * 2) / PI, v, 0.004)
      p.setXYZ(i, x, a[1], a[2])
    }
    g.computeVertexNormals(); sticker.geometry.dispose(); sticker.geometry = g; sticker.position.set(0, 0, 0); sticker.rotation.set(0, 0, 0)
    for (let i = 0; i < 9; i++) S.strip(gap, 24, (u, off) => { const k = mix(-0.8, 0.8, u), q = K(3 - abs(k) * rwP, G.rwBase + 0.1 + i * 0.062, off - 0.005); return [q[0] * sign(k || 1), q[1], q[2]] }, 0.0018)
    // High-level stop lamp, aerial
    S.block(red, 0, K(3, T1 - 0.06)[1], K(3, T1 - 0.06)[2] - 0.02, 0.3, 0.018, 0.02, 0.006)
    S.rod(trim, [0, roofY(0, G.b1 - 0.2) - 0.004, G.b1 - 0.2], [0, roofY(0, G.b1 - 0.2) + 0.24, G.b1 - 0.02], 0.006, 0.0025)
    S.block(trim, 0, roofY(0, G.b1 - 0.2) + 0.006, G.b1 - 0.2, 0.034, 0.022, 0.06, 0.01)
  }
  spec.extra?.({ S, B: (s, n, off) => B(total - s, n, off), K, Z, model, rear, G, roofY, mats: { paint, trim, gloss, gap, chrome } })
  const kit = model.team ? teamKit : model.police ? policeKit : model.taxi ? taxiKit : null
  kit?.({ S, B, Z, K, G, belt, top, shoulder, O, total, toN, sideP, wsP, hood, roofY, spec, model, rear, cut, sCut, lamps, beacons: ctx.beacons, std, mats: { paint, trim, gloss, gap, chrome, bowl, lens, amber, ice, head, under } })
  // Roundels
  const roundel = (on, dir) => {
    S.plate(chrome, on, { n: 2, off: 0.004, dome: 0.003, rings: 3, seg: 36 })
    S.plate(gloss, (a, b, o) => on(a * 0.93, b * 0.93, o), { n: 2, off: 0.0072, dome: 0.001, rings: 2, seg: 36 })
    const blue = std(0x1273bf, 0.1, 0.25), pearl = std(0xe8ecee, 0.1, 0.25)
    for (let j = 0; j < 4; j++) S.patch(j % 2 ? blue : pearl, 10, 1, (u, v) => { const a = ((j + u) * PI) / 2, r = max(0.01, v) * 0.6; return on(cos(a) * r, sin(a) * r, 0.0092) })
  }
  if (model.golf) {
    vw(S, at(B), chrome, gloss, 0.735, 0.056); vw(S, (s, n, off) => { const q = B(total - abs(s), n, off); return [q[0] * (s < 0 ? -1 : 1), q[1], q[2]] }, chrome, gloss, 0.84, 0.048)
  } else {
    const y = shoulder(rear - 0.1) + spec.badge
    roundel((a, b, off) => { const s = a * 0.036, q = B(total - abs(s), toN(rear - 0.1, y) + b * 0.034, off); return [q[0] * (s < 0 ? -1 : 1), q[1], q[2]] })
    roundel((a, b, off) => { const s = O.byZ(spec.front + 0.115 - b * 0.036), z = edge(s)[2]; return [a * 0.036, hoodY(0, z) + off, z] })
  }
  exhaust(ctx, spec, { chrome, gap })
  cabin(S, ctx, spec, { trim, gloss, gap, chrome })
  dressWheels(ctx, spec, { chrome, gap, trim })
  // Engine bay and boot floor stay dark behind the grilles
  return true
}
const at = (B) => (s, n, off) => { const q = B(abs(s), n, off); return [q[0] * (s < 0 ? -1 : 1), q[1], q[2]] }
function vw(S, on, chrome, gloss, n0, r) {
  const f = (a, b, off) => on(a * r, n0 + b * r, off), line = (l) => S.tube(chrome, l.map(([a, b]) => f(a, b, 0.012)), 0.0042, { n: 24, sides: 6 })
  S.plate(gloss, f, { n: 2, off: 0.006, rings: 3 })
  S.tube(chrome, ring(2, (a, b) => f(a, b, 0.009), 32), 0.0052, { closed: true, n: 64 })
  for (const l of [[[-0.4, 0.84], [-0.03, 0.06]], [[0.4, 0.84], [0.03, 0.06]], [[-0.86, 0.36], [-0.42, -0.78]], [[-0.42, -0.78], [0, -0.06]], [[0, -0.06], [0.42, -0.78]], [[0.42, -0.78], [0.86, 0.36]]]) S.rod(chrome, f(...l[0], 0.012), f(...l[1], 0.012), 0.0045, 0.0045, 6)
}
const asinP = (r, n) => (Math.asin(clamp(r) ** (n / 2)) * 2) / PI

// Rolled steel tail pipes with a sooty bore, in the group the workshop scales.
function exhaust({ tips, rear, model }, spec, { chrome, gap }) {
  if (!tips) return
  for (const o of [...tips.children]) { tips.remove(o); o.geometry.dispose() }
  const S = new Sculptor(() => tips), soot = new T.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 1, side: T.BackSide }), steel = chrome.clone()
  steel.color.set(0xb9b4ab); steel.roughness = 0.24; steel.side = T.DoubleSide
  tips.userData.at = spec.pipes.map((x) => [x, 0.202, rear - 0.018])
  for (const x of spec.pipes) {
    const r = spec.pipe, prof = (l) => new T.LatheGeometry(l.map((p) => new T.Vector2(...p)), 36).rotateX(PI / 2)
    const put = (m, g) => { g.translate(x, 0.202, rear - 0.052); S.add(g, m) }
    put(steel, prof([[r * 0.86, -0.16], [r * 0.9, -0.05], [r, 0], [r * 1.01, 0.028], [r * 0.97, 0.034], [r * 0.9, 0.029]]))
    put(soot, prof([[r * 0.9, 0.029], [r * 0.86, -0.12]]))
    put(gap, new T.CircleGeometry(r * 0.86, 24).translate(0, 0, -0.1))
  }
}

// What shows through the windows: trimmed seats, dash, door cards, headliner.
function cabin(S0, { interior, model }, spec, { trim }) {
  if (!interior) return
  const column = interior.children.find((o) => o.isGroup)
  for (const o of [...interior.children]) if (o !== column) { interior.remove(o); o.geometry.dispose() }
  const S = new Sculptor(() => interior), cloth = new T.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.95 }), hide = new T.MeshStandardMaterial({ color: 0x131416, roughness: 0.6 })
  const liner = new T.MeshStandardMaterial({ color: 0x4a4b4a, roughness: 1 }), bench = cloth.clone(), belt = new T.MeshStandardMaterial({ color: 0xa31217, roughness: 0.8 })
  liner.userData.shell = bench.userData.shell = true
  const race = !!model.turbo || !!model.chameleon
  for (const x of [-0.38, 0.38]) {
    S.block(cloth, x, 0.5, 0.2, 0.5, 0.16, 0.54, 0.06)
    for (const s of [-1, 1]) {
      S.block(hide, x + s * 0.215, 0.555, 0.2, 0.1, 0.15, 0.5, 0.045, [0, 0, s * 0.25])
      S.block(hide, x + s * 0.2, 0.86, 0.5, 0.11, 0.5, 0.17, 0.05, [-0.22, s * 0.3, 0])
    }
    S.block(cloth, x, 0.86, 0.52, 0.42, 0.62, 0.13, 0.055, [-0.22, 0, 0])
    if (race) { for (const s of [-1, 1]) S.block(belt, x + s * 0.09, 0.93, 0.455, 0.05, 0.5, 0.012, 0.005, [-0.22, 0, 0]) }
    else for (const s of [-1, 1]) S.rod(trim, [x + s * 0.06, 1.12, 0.585], [x + s * 0.06, 1.2, 0.6], 0.007)
    S.block(cloth, x, race ? 1.16 : 1.235, race ? 0.59 : 0.605, 0.27, 0.16, 0.09, 0.045, [-0.18, 0, 0])
  }
  // Rear bench, parcel shelf
  S.block(bench, 0, 0.5, 1.02, 1.2, 0.2, 0.46, 0.07); S.block(bench, 0, 0.78, 1.27, 1.22, 0.52, 0.14, 0.06, [-0.3, 0, 0])
  S.block(bench, 0, 0.9, model.wagon ? 1.8 : 1.52, 1.36, 0.02, model.wagon ? 0.8 : 0.44, 0.01)
  // Dash with a cowl for the instruments, console
  S.patch(trim, 34, 14, (u, v) => {
    const x = (u * 2 - 1) * 0.74, a = v * PI * 0.62, h = 0.035 * Math.exp(-(((x + 0.38) / 0.2) ** 4))
    return [x, 0.72 + 0.2 * sin(a) + h * sin(a), -0.62 - 0.36 * cos(a) + 0.02 * (1 - (x / 0.74) ** 2) + 0.36 * 0.6]
  }, { core: [0, 0.4] })
  S.block(trim, 0, 0.52, -0.02, 0.22, 0.24, 0.86, 0.05); S.rod(trim, [0, 0.62, 0.02], [0, 0.78, 0.05], 0.012); S.place(hide, new T.SphereGeometry(0.025, 14, 10), [0, 0.79, 0.052], [0, 1, 0])
  for (const s of [-1, 1]) { S.block(trim, s * 0.745, 0.7, -0.08, 0.05, 0.42, 1.05, 0.02); S.block(cloth, s * 0.722, 0.74, -0.08, 0.03, 0.16, 0.8, 0.014); S.block(hide, s * 0.7, 0.72, 0.02, 0.06, 0.05, 0.46, 0.02) }
  { const a = spec.green.a1 + 0.12, b = spec.green.b1 - 0.14; S.block(liner, 0, spec.green.y(0.4) - 0.028, (a + b) / 2, 1.1, 0.012, b - a, 0.005) }
  S.block(trim, 0, 1.235, -0.06, 0.24, 0.062, 0.03, 0.012)
}
