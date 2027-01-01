const { sin, exp, max, min, abs, tanh, sqrt } = Math
const clamp = (v, a, b) => min(b, max(a, v))

// Weight of the driver's head. Reads the forces the physics already reports
// and never writes anything back. `calm` is the reduced-motion option.
export class SudetyCamera {
  constructor() { this.reset() }
  reset() { this.s = { x: [0, 0], y: [0, 0], z: [0, 0], roll: [0, 0], pitch: [0, 0], look: [0, 0] }; this.v = null; this.g = this.lat = 0; this.fov = 0; this.path = 0 }
  spring(name, target, k, c, dt) {
    const p = this.s[name]
    p[1] += ((target - p[0]) * k - p[1] * c) * dt
    return (p[0] += p[1] * dt)
  }
  update(dt, { car, v, x, rpm, inside, calm, t }) {
    if (this.v === null) this.v = v
    // Standard handling reports no longitudinal force: take it from speed.
    if (dt > 0) this.g += (clamp((v - this.v) / dt / 9.81, -1.4, 1.4) - this.g) * (1 - exp(-dt * 7))
    this.v = v
    const lat = clamp(car.latG ?? (car.yaw || 0) * v / 9.81, -1.3, 1.3), long = clamp(car.longG ?? this.g, -1.3, 1.3)
    this.lat += (lat - this.lat) * (1 - exp(-dt * 9))
    this.path += v * dt
    const m = calm ? 0 : 1, on = min(1, v / 14), p = this.path
    // Ruts and packed snow; the wheels off the ploughed lane shake harder.
    const edge = clamp((abs(x) - 3.4) / 1.6, 0, 1)
    const bump = (sin(p * 0.83) * 0.5 + sin(p * 1.97 + 1.3) * 0.3 + sin(p * 4.7 + 2.1) * 0.2) * on * (0.45 + edge * 1.5)
    const buzz = (0.35 + 0.65 * clamp((rpm - 2500) / 4500, 0, 1)) * (rpm > 0 ? 1 : 0)
    const out = {
      latG: lat, longG: long,
      x: this.spring('x', -this.lat * 0.03 * m, 90, 13, dt),
      y: this.spring('y', bump * 0.0055 * m, 420, 24, dt) + sin(t * 171) * 0.00022 * buzz * m,
      z: this.spring('z', long * 0.03 * m, 80, 13, dt),
      roll: this.spring('roll', this.lat * 0.017 * m, 70, 12, dt),
      pitch: this.spring('pitch', long * 0.011 * m + bump * 0.0012 * m, 90, 13, dt),
      look: this.spring('look', clamp((car.steering || 0) * 0.16, -0.075, 0.075) * m * on, 26, 10, dt),
    }
    this.fov += ((calm ? 0 : 5 * tanh((v / 40) ** 2) + max(0, long) * 0.8) - this.fov) * (1 - exp(-dt * 3))
    out.fov = this.fov * (inside ? 1 : 1.2)
    for (const k in this.s) if (!isFinite(this.s[k][0])) this.reset()
    return out
  }
}
