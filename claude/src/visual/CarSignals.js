// What a driver would switch on and what the brakes would show: indicators,
// hazard lights and disc heat. It reads the ride and never writes to the car,
// so the physics, the controls and the online packets know nothing about it.
const { abs, max, min, sign } = Math
const LEFT = 1, RIGHT = 2, PERIOD = 700, LIT = 400

export class CarSignals {
  constructor() { this.reset() }
  reset() {
    this.heat = [0, 0]
    this.side = 0; this.hold = 0; this.rest = 0
    this.panic = 0; this.fast = 0
    this.since = 0; this.on = 0
  }
  // dt of driving; hand is the lever, foot the pedal, hit an impact in km/h.
  step(dt, { speed = 0, steer = 0, slip = 0, drifting = false, foot = false, hand = false, reverse = false, dead = false, hit = 0 }, now = performance.now()) {
    // Work of the pads grows with speed, the wind through the wheel cools them.
    const pace = min(1.4, speed / 30), locked = hand && speed > 1
    const gain = [foot ? 0.95 : 0, (foot ? 0.5 : 0) + (locked ? 0.7 : 0)]
    for (const i of [0, 1]) {
      const q = this.heat[i]
      this.heat[i] = max(0, min(1, q + dt * (gain[i] * pace * (1.12 - q) - q * (0.045 + 0.05 * pace))))
    }
    // A slow, deliberate turn is signalled, a slide never. Tight turns have
    // some slip of their own even while the tyres roll.
    const sliding = (drifting || abs(slip) > 0.5) && speed > 3
    const turning = speed > 0.7 && speed < 11 && !sliding && !reverse && abs(steer) > 0.17
    this.hold = turning && (!this.side || sign(steer) === this.side) ? this.hold + dt : 0
    if (this.hold > 0.22) this.side = sign(steer)
    this.rest = abs(steer) < 0.07 || sign(steer) !== this.side ? this.rest + dt : 0
    if (this.side && (this.rest > 0.45 || speed > 15 || sliding || reverse)) this.side = 0
    // Hazards: a hard hit, an emergency stop, or a car that will not go on.
    this.fast = foot && !sliding ? max(this.fast, speed) : 0
    if (hit >= 25) this.panic = 9
    if (this.fast > 20 && speed < 2) { this.panic = 6; this.fast = 0 }
    this.panic = max(0, this.panic - dt)
    if (dead) this.panic = max(this.panic, 0.5)
    const on = this.panic ? LEFT | RIGHT : this.side < 0 ? LEFT : this.side > 0 ? RIGHT : 0
    // The first flash comes at once, like a relay that has just closed.
    if (on && !this.on) this.since = now
    this.on = on
  }
  // The lamps burning at this moment: 1 left, 2 right.
  lit(now = performance.now()) { return this.on && (now - this.since) % PERIOD < LIT ? this.on : 0 }
}

// Colour of hot iron for a disc of the given heat, written into its material.
export function glowDisc(material, heat) {
  const g = max(0, min(1, (heat - 0.22) / 0.7))
  material.emissive.setRGB(1, 0.035 + 0.26 * g ** 3, 0.004 + 0.05 * g ** 5)
  material.emissiveIntensity = 2.8 * g ** 1.9
}
// Shown by the instrument clusters.
export const telltale = { bits: 0 }
