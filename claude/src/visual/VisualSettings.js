const KEY = 'beta_dryftem_gfx_v1'
export const GfxProfile = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  ULTRA: 'ULTRA',
  EXTREME: 'EXTREME',
  CINEMATIC: 'CINEMATIC',
})
// Keep the first twelve flags compatible with the original shader and saved preferences.
export const flags = [
  'texture',
  'normal',
  'roughness',
  'ao',
  'sky',
  'shadows',
  'planar',
  'scatter',
  'snow',
  'volumetricFog',
  'motionBlur',
  'grade',
  'bloom',
  'smoke', 'relief', 'trees', 'leaves', 'flow',
]
function preset(
  profile,
  resolutionScale,
  shadowSize,
  aoSamples,
  mirrorScale,
  bloomIntensity,
  blurSamples,
  particles,
  anisotropy,
) {
  return Object.freeze({
    profile,
    resolutionScale,
    shadowSize,
    aoSamples,
    mirrorScale,
    bloomIntensity,
    blurSamples,
    particles,
    anisotropy,
    reflections: mirrorScale ? 'planar' : profile === 'LOW' ? 'off' : 'env',
    texture: true,
    normal: true,
    roughness: true,
    ao: !!aoSamples,
    sky: true,
    shadows: !!shadowSize,
    planar: !!mirrorScale,
    scatter: profile !== 'LOW',
    snow: true,
    volumetricFog: !!mirrorScale,
    motionBlur: !!blurSamples,
    grade: true,
    bloom: !!bloomIntensity,
    smoke: true,
    relief: profile !== 'LOW',
    trees: profile !== 'LOW',
    leaves: profile !== 'LOW',
    flow: profile !== 'LOW',
  })
}
const profiles = {
  CINEMATIC: preset('CINEMATIC', 1, 2048, 8, .75, .86, 5, 5, 16),
  LOW: preset('LOW', 0.7, 0, 0, 0, 0, 0, 1, 1),
  MEDIUM: preset('MEDIUM', 0.9, 512, 4, 0, 0.45, 0, 2, 2),
  HIGH: preset('HIGH', 1, 1024, 4, 0, 0.6, 0, 3, 4),
  ULTRA: preset('ULTRA', 1, 2048, 6, 0.5, 0.8, 3, 3, 8),
  EXTREME: preset('EXTREME', 1, 4096, 6, 0.5, 0.9, 4, 4, 16),
}
export const renderScales = [1, 0.77, 0.67, 0.59, 0.5]
export const DefaultSettings = profiles.HIGH
export class VisualSettings {
  constructor(coarse = false) {
    this.fx = new Float32Array(flags.length)
    let data = {},
      legacy = {}
    try {
      legacy = JSON.parse(localStorage.beta_dryftemSettings) || {}
    } catch {}
    try {
      data = JSON.parse(localStorage.getItem(KEY)) || {}
    } catch {}
    this.next = data.next ?? true
    // 'auto' follows the measured hardware, 'manual' is the player's own choice.
    // Saves from before the chooser never asked, so they get the new default.
    this.pick = data.pick || (data.profile || legacy.profile != null ? 'manual' : 'auto')
    this.auto = data.pick ? !!data.auto : true
    // Edge-aware enlarging with sharpening, and the share of the screen's
    // resolution drawn in 3D (0: as the profile says).
    this.upscale = data.upscale ?? true
    this.sharp = data.sharp >= 0 && data.sharp <= 1 ? +data.sharp : 0.7
    this.render = renderScales.includes(data.render) ? data.render : 0
    this.inside = !!(data.inside ?? legacy.inside)
    const old = ['LOW', 'HIGH', 'ULTRA'][legacy.profile] || (legacy.ultra ? 'ULTRA' : null)
    this.setProfile(
      Object.hasOwn(profiles, data.profile) ? data.profile : old || (coarse ? 'LOW' : 'HIGH'),
      false,
    )
    flags.forEach((key, i) => {
      // Old HIGH saved the default blur as true, even without manual edits.
      if (key === 'motionBlur' && data.profile === 'HIGH' && !data.revision) return
      const v = data.profile ? data[key] : legacy.profile === -1 ? legacy.fx?.[i] : null
      if (typeof v === 'boolean' || v === 0 || v === 1) this.state[key] = !!v
    })
    this.sync(false)
  }
  setProfile(profile, save = true) {
    if (!Object.hasOwn(profiles, profile)) return
    this.state = { ...profiles[profile] }
    this.sync(save)
  }
  chooseAuto(profile, save = true) {
    this.pick = 'auto'
    this.setProfile(profile, save)
  }
  choose(pick, auto) {
    this.pick = pick
    this.auto = auto
    this.sync(true)
  }
  getProfileConfig() {
    return profiles[this.state.profile]
  }
  // Share of the screen's resolution before the automatic scaling.
  get scale() {
    return this.render || this.state.resolutionScale
  }
  get(key) {
    return this.state[key]
  }
  set(key, value) {
    if (key === 'auto' || key === 'next' || key === 'upscale') this[key] = !!value
    else if (key === 'sharp') this.sharp = Math.min(1, Math.max(0, +value || 0))
    else if (key === 'render') this.render = renderScales.includes(+value) ? +value : 0
    else if (key === 'inside') this.inside = !!value
    else if (flags.includes(key)) this.state[key] = !!value
    else return
    this.sync(true)
  }
  sync(save) {
    const s = this.state,
      p = this.getProfileConfig()
    s.planar = s.planar && p.planar
    this.custom = flags.some((key) => s[key] !== p[key])
    flags.forEach((key, i) => (this.fx[i] = +s[key]))
    s.shadowSize = s.shadows ? p.shadowSize || 512 : 0
    s.mirrorScale = s.planar ? p.mirrorScale : 0
    s.reflections = s.planar ? 'planar' : p.profile === 'LOW' ? 'off' : 'env'
    s.aoSamples = s.ao ? p.aoSamples || 4 : 0
    s.blurSamples = s.motionBlur ? p.blurSamples || 3 : 0
    s.bloomIntensity = s.bloom ? p.bloomIntensity || 0.45 : 0
    if (save)
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...s, revision: 3, pick: this.pick, next:this.next, auto:this.auto, upscale: this.upscale, sharp: this.sharp, render: this.render, inside: this.inside }))
      } catch {}
  }
}
