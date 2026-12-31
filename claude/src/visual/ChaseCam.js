const { exp, max, min, abs, tanh, sin, cos } = Math
const clamp = (v, a, b) => min(b, max(a, v))

// Weight of the camera that follows the car. Reads speed and yaw rate from the
// physics, moves only the picture and never writes anything back.
export class ChaseCam {
  constructor() { this.kicked = false; this.reset() }
  reset() { this.last = this.v = null; this.acc = this.lat = this.kick = 0; this.s = { back: [0, 0], side: [0, 0], y: [0, 0], roll: [0, 0], pitch: [0, 0] } }
  spring(name, goal, k, c, dt) {
    const p = this.s[name]
    p[1] += ((goal - p[0]) * k - p[1] * c) * dt
    return (p[0] += p[1] * dt)
  }
  // Give the lens back exactly as resize() left it.
  rest(camera, fov) {
    this.reset()
    if (!this.kicked) return
    this.kicked = false
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  // `lens` is false where the scene already widens and leans the view (SUDETY).
  apply(camera, { t, v, yawRate = 0, heading, spin = 0, fov, lens }) {
    const dt = this.last === null ? 0 : clamp(t - this.last, 0, 0.05)
    this.last = t
    if (this.v === null) this.v = v
    if (dt > 0) {
      this.acc += (clamp((v - this.v) / dt, -13, 9) - this.acc) * (1 - exp(-dt * 6))
      this.lat += (clamp(yawRate * v, -13, 13) - this.lat) * (1 - exp(-dt * 7))
    }
    this.v = v
    const m = (1 - spin) ** 2
    const back = this.spring('back', this.acc * 0.05 * m, 42, 10.5, dt), side = this.spring('side', -this.lat * 0.019 * m, 36, 9.5, dt)
    const y = this.spring('y', -abs(this.lat) * 0.006 * m + this.acc * 0.006 * m, 46, 11, dt)
    camera.position.x += side * cos(heading) - back * sin(heading)
    camera.position.z += side * sin(heading) + back * cos(heading)
    camera.position.y += y
    camera.rotation.x += this.spring('pitch', this.acc * 0.0011 * m, 60, 12, dt)
    if (lens) {
      camera.rotation.z += this.spring('roll', -this.lat * 0.0013 * m, 50, 11, dt)
      this.kick += (7 * tanh((v / 36) ** 2) + max(0, this.acc) * 0.16 - this.kick) * (1 - exp(-dt * 3))
      if (abs(camera.fov - fov - this.kick) > 0.02) { camera.fov = fov + this.kick; camera.updateProjectionMatrix(); this.kicked = true }
    }
    for (const k in this.s) if (!isFinite(this.s[k][0])) this.reset()
  }
}
