import * as T from '../../three.js'
function panorama(daylight) {
  const w = 1024,
    h = 512,
    data = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = (x / w - 0.5) * Math.PI * 2,
        b = (y / h - 0.5) * Math.PI,
        delta = Math.cos(a + 1.12) * Math.cos(b) * 0.974 + Math.sin(b) * 0.226
      let halo = Math.pow(Math.max(0, delta), 42),
        moon = delta > 0.99962 ? 12 : 0,
        sky = Math.exp(-Math.abs(b) * 4),
        ridge = 0.055 + 0.038 * Math.sin(13 * a) + 0.02 * Math.sin(32 * a) + 0.008 * Math.cos(a * 109)
      let k = b < ridge ? 0.24 : 1,
        star = b > 0.15 && Math.sin(x * 399 + y * 8.331) > 0.999993 ? 0.6 : 0
      const rgb = [
        0.003 + 0.09 * sky * k + 0.17 * halo + moon + star,
        0.009 + 0.177 * sky * k + 0.27 * halo + moon + star,
        0.033 + 0.32 * sky * k + 0.46 * halo + moon + star,
        1,
      ]
      if (daylight) {
        const horizon = Math.exp(-Math.abs(b) * 2.8)
        const sun = Math.pow(Math.max(0, Math.cos(a + 1.12) * Math.cos(b) * 0.79 + Math.sin(b) * 0.613), 125)
        rgb[0] = (0.12 + 0.62 * horizon + 5 * sun) * k
        rgb[1] = (0.32 + 0.51 * horizon + 4 * sun) * k
        rgb[2] = (0.66 + 0.32 * horizon + 3 * sun) * k
      }
      data.set(rgb, (y * w + x) * 4)
    }
  let env = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  return env
}

export class EnvironmentMaps {
  constructor(renderer) {
    this.maps = new Map()
    this.generator = new T.PMREMGenerator(renderer)
  }
  apply(scene, name, settings, U) {
    const night = name === 'night',
      use = settings.get('reflections') !== 'off'
    let entry = this.maps.get(night)
    if (!entry) {
      entry = { sky: panorama(!night) }
      this.maps.set(night, entry)
    }
    if (use && !entry.target) entry.target = this.generator.fromEquirectangular(entry.sky)
    scene.environment = use ? entry.target.texture : null
    scene.background = settings.get('sky') ? entry.sky : U.haze.value
    scene.backgroundIntensity = { sunset: 0.48, rain: 0.45, fog: 0.84, night: 1.25 }[name] || 1
  }
  dispose() {
    for (const { sky, target } of this.maps.values()) {
      sky.dispose()
      target?.dispose()
    }
    this.maps.clear()
    this.generator.dispose()
  }
}
