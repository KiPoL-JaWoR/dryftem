// Driving on with a boiled engine or a flat tyre. Wheels: 0 front left,
// 1 rear left, 2 front right, 3 rear right, as in the damage bits.
const { min, max, abs, exp, sign } = Math
const clip = (x, a, b) => max(a, min(b, x))
// Seconds: engine without water, flapping carcass, bare rim.
export const SEIZE = 60, FLAP = 6, GRIND = 60
export const fresh = () => ({ torn: 0, bare: 0, flap: [0, 0, 0, 0], shed: 0, rims: [0, 0, 0, 0], boil: null, seized: false })
export const WHEELS = ['lewy przód', 'lewy tył', 'prawy przód', 'prawy tył']
export const wheelNames = (mask) => WHEELS.filter((_, i) => mask >> i & 1)

// State of a new drive. Flat tyres, ground rims and a seized engine stay with the car.
export function load(d) {
  const f = fresh()
  if (!d) return f
  f.torn = d.flat || 0
  if (Array.isArray(d.rims)) f.rims = [0, 1, 2, 3].map((i) => f.torn >> i & 1 ? clip(+d.rims[i] || 0, 0, 1) : 0)
  // The rubber has gone from these; damage saved before knew only worn rims.
  f.bare = (d.bare ?? f.rims.reduce((m, r, i) => m | (r > 0.02 ? 1 << i : 0), 0)) & f.torn
  f.seized = !!d.seized
  return f
}
// What has to be kept with the car, on top of its other damage.
export function store(d, f) {
  const next = { dents: [], total: 0, zone: 'mechanika', ...d, flat: f.torn, bare: f.bare || undefined, rims: f.torn ? f.rims.map((r) => Math.round(r * 50) / 50) : undefined, seized: f.seized || undefined }
  next.total = max(next.total || 0, f.seized ? 40 : f.torn ? 8 : next.leak ? 15 : 0)
  return next
}
// Ziomek's repair on the road: all mechanical parts. Dents, lamps and torn
// panels stay until the full repair in the garage.
export function mended(d) {
  if (!d) return null
  const { flat, bare, rims, seized, leak, pull, bent, turbo, pipe, dead, ...rest } = d
  return rest.dents?.length || rest.lamps || rest.parts ? { ...rest, total: (rest.total || 0) / 2 } : null
}
export const gone = (f) => f.rims.reduce((n, r, i) => n + (f.torn >> i & 1 && r >= 1 ? 1 : 0), 0)
// Two rims ground away: the car lies on its hubs and only spins them.
export const stranded = (f) => gone(f) >= 2
export const enginePower = (f) => (f.seized ? 0 : f.boil == null ? 1 : clip(1 - f.boil / SEIZE, 0, 1) ** 0.8)

// Before each physics step: how each wheel holds and drags. Nothing on a sound car.
export function prepare(c, f) {
  c.power = enginePower(f)
  c.stalled = f.seized
  if (!f.torn) { c.wheelGrip = c.wheelDrag = null; c.sure = 1; return }
  const stuck = stranded(f), G = (c.wheelGrip ||= [1, 1, 1, 1]), D = (c.wheelDrag ||= [0, 0, 0, 0])
  for (let i = 0; i < 4; i++) {
    const worn = f.rims[i], flat = f.torn >> i & 1, bare = f.bare >> i & 1
    // An empty tyre first, bare steel sliding over asphalt once it has come off.
    G[i] = !flat ? 1 : worn >= 1 ? 0.06 : bare ? 0.32 - 0.08 * worn : 0.46
    D[i] = !flat ? 0 : worn >= 1 ? 0.5 : bare ? 0.07 + 0.09 * worn : 0.1
    if (stuck) { if (i & 1) G[i] = min(G[i], 0.02); if (flat) D[i] = 0.75 }
  }
  // How much the driving aids can still do: nothing without a rear axle.
  c.sure = clip(min(1, (G[1] + G[3]) / 2) * 1.25 - 0.25, 0, 1)
}

// After the single-track models, which do not know separate wheels.
export function dragBody(c, h) {
  const D = c.wheelDrag
  if (!D || !c.speed) return
  const way = c.reverse ? -1 : 1
  let slow = 0, turn = 0
  for (let i = 0; i < 4; i++) { const a = D[i] * 0.25 * 9.81; slow += a; turn += (i < 2 ? -1 : 1) * a }
  // The dragging side holds the car back and turns it towards itself.
  // EASY damps every turn the driver did not ask for, so it needs more.
  c.yaw += turn * (c.easy ? 1.8 : 0.9) * way * min(1, c.speed / 4) * h
  c.speed = max(0, c.speed - slow * h)
}

// Progress of the damage. Returns what has just happened: 'seized', 'rim', 'stuck'.
// Tyres that have just come off are marked in f.shed until the game has shown it.
export function progress(c, f, h) {
  let event = ''
  if (f.boil != null && !f.seized) {
    f.boil += h
    // Slower and slower: the speed still possible falls to nothing in a minute.
    const top = 34 * (1 - f.boil / SEIZE) ** 1.1
    if (!(f.boil < SEIZE)) { f.boil = SEIZE; f.seized = true; event = 'seized' }
    else if (c.speed > top) c.speed = max(top, c.speed - 9 * h)
  }
  if (f.seized) {
    c.gas = 0; c.rpm = 0; c.revMix = 0
    c.speed = c.speed < 0.25 ? 0 : max(0, c.speed * exp(-0.35 * h) - 1.3 * h)
  }
  if (f.torn) {
    const before = gone(f), many = (f.torn & 1) + (f.torn >> 1 & 1) + (f.torn >> 2 & 1) + (f.torn >> 3 & 1)
    for (let i = 0; i < 4; i++) {
      if (!(f.torn >> i & 1) || f.rims[i] >= 1) continue
      // Rolling or spinning under power wears the steel, standing does not.
      const turning = max(c.speed, i & 1 ? min(12, 9 * (c.spin || 0)) * (c.gas || 0) : 0)
      if (!(f.bare >> i & 1)) {
        // The carcass flaps round a few times, then it jumps off the rim.
        f.flap[i] += h * min(1, turning / 5)
        if (f.flap[i] >= FLAP) {
          f.bare |= 1 << i; f.shed |= 1 << i
          // It wedges under the car for a moment: a jerk towards its side.
          c.yaw += (i < 2 ? -1 : 1) * 0.7 * min(1, c.speed / 9) * (c.reverse ? -1 : 1)
          c.speed *= 0.84
        }
        continue
      }
      f.rims[i] = min(1, f.rims[i] + h / GRIND * min(1, turning / 3) * (many > 1 ? 1 : 0.6))
    }
    const now = gone(f)
    if (now > before) event ||= now >= 2 && before < 2 ? 'stuck' : 'rim'
  }
  return event
}
// Sparks of a wheel: 0 none, 1 a full shower. Rubber first has to come off.
export const sparking = (c, f, i) => {
  if (!(f.torn & f.bare & 1 << i)) return 0
  const spin = i & 1 ? min(10, 9 * (c.spin || 0)) * (c.gas || 0) : 0
  return clip(max(c.speed / 12, spin / 9), 0, 1)
}
// Height of each hub above the road. Sound .326, empty tyre .26, then the rim itself.
export const RIM = 0.2255
export const rimScale = (worn) => 1 - 0.62 * clip(worn, 0, 1)
export const hubHeight = (flat, bare, worn) => (!flat ? 0.326 : bare ? RIM * rimScale(worn) : 0.26)
// The body settles on its wheels: how deep, and tilted forwards and sideways.
export function settle(heights) {
  const d = heights.map((y) => 0.326 - y)
  return { down: (d[0] + d[1] + d[2] + d[3]) / 4, pitch: (d[1] + d[3] - d[0] - d[2]) / 2 / 2.7, roll: (d[2] + d[3] - d[0] - d[1]) / 2 / 1.6 }
}
