import * as T from '../../three.js'
// Key colour, strength, sky bounce, ground bounce, exposure, haze, visibility.
const skies = {
  day: [0xffefd7, 3.55, 0xd5e7ff, 0x92857b, 1.08, 0xa5bed5, 180],
  sunset: [0xffb57a, 2.7, 0xb9b3cc, 0x5a4f5c, 1.02, 0xb8937f, 165],
  night: [0xadcaff, 1.28, 0x8497bb, 0x2c2e3c, 1.04, 0x26344b, 150],
  thunder: [0x9db8ee, 0.8, 0x7384aa, 0x23252f, 1.04, 0x151c29, 120],
  snow: [0xe7f4ff, 2.48, 0xe0f3ff, 0xa1b6cb, 1, 0xc0d5e6, 132],
  rain: [0xdbe4ff, 1.78, 0xb3bfda, 0x676781, 0.94, 0x7489a3, 105],
  fog: [0xfff1de, 1.44, 0xdce9ff, 0x898c95, 1, 0xb9c7d2, 62],
}
export class LightingPipeline {
  constructor(scene, renderer, settings, U) {
    this.renderer = renderer
    this.settings = settings
    this.U = U
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping
    this.sunLight = new T.DirectionalLight()
    this.fillLight = new T.HemisphereLight()
    this.ambientLight = new T.AmbientLight(0xb7c6db, 0.16)
    scene.add(this.sunLight, this.fillLight, this.ambientLight)
    this.applyTimeOfDay('day')
    this.onSettingsChanged()
  }
  applyTimeOfDay(name) {
    if (this.timeOfDay === name) return
    this.timeOfDay = name
    const [key, power, sky, ground, exposure, haze, far] = skies[name] || skies.day
    const { sunLight: s, fillLight: f, U } = this
    s.position.set(0.44, name === 'sunset' || name === 'night' || name === 'thunder' ? 0.23 : 0.78, -0.9).normalize()
    s.color.set(key)
    s.intensity = power
    f.color.set(sky)
    f.groundColor.set(ground)
    f.intensity = name === 'night' ? 0.84 : name === 'thunder' ? 0.72 : 1.55
    this.level = 0; this.base = [power, f.intensity, exposure, haze]
    this.renderer.toneMappingExposure = exposure
    U.sunDir.value.copy(s.position)
    U.direct.value.copy(s.color).multiplyScalar(power * 0.245)
    U.fill.value.copy(f.color).multiplyScalar(f.intensity * 0.29)
    U.haze.value.set(haze)
    U.visibility.value = far
  }
  // Lightning: for a moment everything is brighter than day, then back to what it was.
  flash(level) {
    if (this.level === level) return
    this.level = level
    const [power, sky, exposure, haze] = this.base, { U, sunLight: s, fillLight: f } = this
    s.intensity = power * (1 + 9 * level); f.intensity = sky * (1 + 7 * level)
    U.direct.value.copy(s.color).multiplyScalar(s.intensity * 0.245)
    U.fill.value.copy(f.color).multiplyScalar(f.intensity * 0.29)
    U.haze.value.set(haze).multiplyScalar(1 + 9 * level)
    this.renderer.toneMappingExposure = exposure * (1 + 1.4 * level)
  }
  onSettingsChanged() {
    // Terrain samples the existing car-centred depth pass. No second native shadow pass.
    const limit = this.renderer.capabilities.maxTextureSize
    const requested = this.settings.get('shadowSize')
    this.shadowSize = Math.min(limit, requested, 2048)
    this.U.texel.value = 1 / Math.max(1, this.shadowSize)
  }
}
