import * as T from '../../three.js'

// Camera work of POWTÓRKA PRO. Everything is worked out from the recorded
// ride and the time in it, so seeking and slow motion show the same picture.
const { sin, cos, min, max, abs, hypot, PI } = Math
const breaks = (p, last) => !last || p.jump || p.resetCar || p.segment !== last.segment

// A drone cannot copy every twitch of the car: average its path over about
// half a second. The window closes towards a cut so that nothing jumps there.
export function smoothPath(frames) {
  let from = 0
  for (let i = 1; i <= frames.length; i++) {
    if (i < frames.length && !breaks(frames[i], frames[i - 1])) continue
    for (let k = from; k < i; k++) {
      const n = min(20, k - from, i - 1 - k)
      let x = 0, z = 0, w = 0
      for (let j = -n; j <= n; j++) { const g = n + 1 - abs(j); x += frames[k + j].X * g; z += frames[k + j].Z * g; w += g }
      frames[k].sx = x / w
      frames[k].sz = z / w
    }
    from = i
  }
}

// The director: a new shot every few seconds, chosen by what the car does next.
const plans = {
  slide: ['track', 'side', 'wheel', 'crane', 'orbit', 'fpv'],
  fast: ['low', 'track', 'mount', 'fpv', 'side'],
  slow: ['orbit', 'crane', 'front'],
}
export function direct(frames) {
  const turn = { slide: 0, fast: 0, slow: 0 }
  let last = ''
  for (let from = 0; from < frames.length;) {
    let end = from + 1
    while (end < frames.length && !breaks(frames[end], frames[end - 1])) end++
    for (let a = from; a < end;) {
      const look = frames.slice(a, min(end, a + 100)), mean = (f) => look.reduce((s, p) => s + f(p), 0) / look.length
      const speed = mean((p) => abs(p.speed)), kind = speed < 4 ? 'slow' : mean((p) => min(1, abs(p.slip))) > 0.2 ? 'slide' : 'fast'
      const list = plans[kind]
      let shot = list[turn[kind]++ % list.length]
      if (shot === last) shot = list[turn[kind]++ % list.length]
      let length = shot === 'wheel' || shot === 'front' || shot === 'mount' ? 110 : 190
      if (end - a - length < 80) length = end - a
      for (let k = a; k < a + length; k++) { frames[k].shot = shot; frames[k].shotAt = frames[a].time }
      a += length
      last = shot
    }
    from = end
  }
}

// An operator's hands: slow drift and a little tremor, in radians at 45°.
const hand = (cam, t, k) => {
  k *= cam.fov / 45
  cam.rotateY((sin(t * 1.31) * 0.6 + sin(t * 2.9 + 1) * 0.3 + sin(t * 9.7) * 0.07) * k)
  cam.rotateX((sin(t * 1.73 + 2) * 0.6 + sin(t * 3.7) * 0.25 + sin(t * 11.3) * 0.07) * k)
}

// Places the camera for the shots that this module adds. Returns the point to
// look at, or null when the view belongs to the older set.
export function extraShot(cam, p, view, vertical) {
  const c = cos(p.flight), s = sin(p.flight), x = p.sx, z = p.sz
  // Metres ahead along the way the car travels and to its right.
  const put = (ahead, right, y) => cam.position.set(x + ahead * s + right * c, y, z - ahead * c + right * s)
  if (view === 'low') {
    put(vertical ? -7.4 : -5.9, 1.9, 0.62)
    cam.fov = vertical ? 60 : 44
    return [p.X + s * 1.2, 0.72, p.Z - c * 1.2]
  }
  if (view === 'side') {
    // Snow banks hide a low camera next to the mountain road.
    put(1.4 + sin(p.time * 0.55) * 1.6, p.snow ? 4.3 : vertical ? 6.6 : 5.6, p.snow ? 2.1 : 0.95)
    cam.fov = vertical ? p.snow ? 76 : 62 : p.snow ? 56 : 44
    return [p.X, 0.66, p.Z]
  }
  if (view === 'crane') {
    const u = min(1, max(0, (p.shotAt === undefined ? p.time % 9 : p.time - p.shotAt) / 3.4)), k = u * u * (3 - 2 * u)
    put(-5.2 - 3 * k, -2.6 + 1.8 * k, 0.9 + 5.6 * k)
    cam.fov = vertical ? 64 : 46
    return [p.X + s, 0.6, p.Z - c]
  }
  if (view === 'orbit') {
    const a = p.time * 0.42 + 0.7, r = vertical ? 7.4 : 5.9
    cam.position.set(x + r * sin(a), 1.35 + 0.45 * sin(p.time * 0.31), z + r * cos(a))
    cam.fov = vertical ? 60 : 42
    return [p.X, 0.62, p.Z]
  }
  if (view === 'mount') {
    // Bolted to the rear wing, looking forward along the side of the car.
    const C = cos(p.yaw), S = sin(p.yaw), at = (a, r, y) => [p.X + a * S + r * C, y, p.Z - a * C + r * S]
    cam.position.set(...at(-2.5, 1.62, 0.86))
    cam.fov = vertical ? 74 : 58
    return at(3.2, 0.95, 0.62)
  }
  return null
}

// Focus this much closer than the point in the middle of the picture.
const nearer = { low: 2.1, mount: 2.2, crane: 1.6, fpv: 0.8 }
const apertures = { low: 0.034, side: 0.055, crane: 0.036, orbit: 0.06, mount: 0.007, fpv: 0.04, track: 0.07, drone: 0.05, free: 0.05, wheel: 0.011, front: 0.011 }
export function finishShot(cam, p, view) {
  if (view === 'track' || view === 'side' || view === 'low') hand(cam, p.time, view === 'track' ? 0.006 : 0.0045)
}

const box = new T.Matrix4(), pose = (x, z, yaw) => new T.Matrix4().makeRotationY(-yaw).setPosition(x, 0, z)
const nowhere = new T.Matrix4().set(0, 0, 0, 99, 0, 0, 0, 99, 0, 0, 0, 99, 0, 0, 0, 1)
// Where every pixel was when the shutter opened. `before` is the ride at that
// moment, or null after a cut. Matrices are relative, so the height that a
// scene adds to the camera and the car together does not matter.
export function expose(cam, now, before, view, target, place) {
  let old = null
  if (before) { place(before); old = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }
  place(now)
  const look = cam.getWorldDirection(new T.Vector3()), [x, y, z] = target()
  const focus = max(0.5, (x - cam.position.x) * look.x + (y - cam.position.y) * look.y + (z - cam.position.z) * look.z - (nearer[view] || 0))
  const lens = { focus, aperture: apertures[view] || 0.05 }
  if (old) {
    const back = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert()
    const car = pose(now.X, now.Z, now.yaw).invert().multiply(back)
    lens.still = new T.Matrix4().multiplyMatrices(old, back)
    lens.body = [car, nowhere]
    lens.moved = [box.clone().multiplyMatrices(old, pose(before.X, before.Z, before.yaw)).multiply(car), new T.Matrix4()]
    const o = now.otherFrame, q = before.otherFrame
    if (o && q) {
      const other = pose(o.X, o.Z, -o.rotation).invert().multiply(back)
      lens.body[1] = other
      lens.moved[1] = new T.Matrix4().multiplyMatrices(old, pose(q.X, q.Z, -q.rotation)).multiply(other)
    }
  }
  return lens
}
