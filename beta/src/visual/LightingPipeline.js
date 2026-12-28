import * as T from '../../three.js'
// Key colour, strength, sky bounce, ground bounce, exposure, haze, visibility.
const skies = {
  day: [0xffefd7, 3.55, 0xd5e7ff, 0x92857b, 1.08, 0xa5bed5, 180],
  sunset: [0xffac69, 2.85, 0xf2bcaf, 0x63536a, 1.02, 0xd08c79, 140],
  night: [0xadcaff, 1.03, 0x8298cb, 0x323350, 0.88, 0x354971, 118],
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
    s.position.set(0.44, name === 'sunset' || name === 'night' ? 0.23 : 0.78, -0.9).normalize()
    s.color.set(key)
    s.intensity = power
    f.color.set(sky)
    f.groundColor.set(ground)
    f.intensity = name === 'night' ? 0.84 : 1.55
    this.renderer.toneMappingExposure = exposure
    U.sunDir.value.copy(s.position)
    U.direct.value.copy(s.color).multiplyScalar(power * 0.245)
    U.fill.value.copy(f.color).multiplyScalar(f.intensity * 0.29)
    U.haze.value.set(haze)
    U.visibility.value = far
  }
  onSettingsChanged() {
    // Terrain samples the existing car-centred depth pass. No second native shadow pass.
    const limit = this.renderer.capabilities.maxTextureSize
    const requested = this.settings.get('shadowSize')
    this.shadowSize = Math.min(limit, requested, 2048)
    this.U.texel.value = 1 / Math.max(1, this.shadowSize)
  }
}
