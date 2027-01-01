// Automatic resolution: looks at the frame rate once a second and answers with
// the share of the picture's size to draw (1 to .65).
const SMALLEST = 0.65
export class Pace {
  constructor() { this.reset() }
  reset() {
    this.scale = 1
    this.plain = false // without the upscaling filters
    this.slow = this.fast = 0
    this.good = this.bad = 0 // seconds for AUTO, see afterDrive
    this.full = 0 // frame rate at full size, before shrinking
    this.held = this.tried = false
  }
  // A new start of the counting, such as after a pause.
  calm() { this.slow = this.fast = 0 }
  take() { const { good, bad } = this; this.good = this.bad = 0; return { good, bad } }
  // Returns true when the picture has to change. filters: upscaling is on.
  second(rate, filters) {
    this.slow = rate < 48 ? this.slow + 1 : 0
    this.fast = rate > 57 ? this.fast + 1 : 0
    if (rate > 57 && this.scale === 1) this.good++
    if (this.held) {
      // A steady 30 is the browser's limit (Low Power Mode on an iPhone or
      // iPad), not a slow card. Anything else is too slow for this profile.
      if (rate < 48 && Math.abs(rate - 30) > 1.5) this.bad++
      if (this.fast < 6 && !(this.slow >= 2 && rate < this.full * 0.85)) return false
      this.held = false
      this.calm()
      if (rate > 57) return false
    }
    const { scale, plain } = this
    if (scale <= SMALLEST && this.slow >= 2 && !this.tried) {
      this.tried = true
      // Shrinking did not help, so the size was not the problem: be sharp again.
      if (rate < this.full * 1.1) { this.scale = 1; this.held = true; this.calm(); return true }
    }
    if (rate < 48 && scale <= SMALLEST) this.bad++
    // Still slow at the smallest size: save the cost of the filters as well.
    if (this.slow >= 4 && scale <= SMALLEST && filters && !plain) { this.plain = true; this.slow = 0 }
    if (this.slow >= 2 && scale === 1) this.full = rate
    this.scale = Math.min(1, Math.max(SMALLEST, scale + (this.slow >= 2 ? -0.1 : this.fast >= 6 ? 0.05 : 0)))
    if (this.scale === scale && this.plain === plain) return false
    // At the smallest size the seconds go on, or the filters would never go.
    if (this.scale !== scale) this.calm()
    return true
  }
}
