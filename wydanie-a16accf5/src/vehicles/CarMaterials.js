import * as T from '../../three.js'

// Cache immutable templates. Each car owns its mutable lights and paint.
export class CarMaterials {
  constructor(detailed = true) {
    this.detailed = detailed
    this.cache = new Map()
  }
  material(parameters, physical = false) {
    const key = JSON.stringify([parameters, physical])
    if (!this.cache.has(key)) {
      const Material = physical && this.detailed ? T.MeshPhysicalMaterial : T.MeshStandardMaterial
      this.cache.set(key, new Material(parameters))
    }
    return this.cache.get(key).clone()
  }
  createPaint({ color, metalness = 0.48, roughness = 0.22 }) {
    return this.material(
      {
        color,
        metalness,
        roughness,
        envMapIntensity: 1.18,
        ...(this.detailed ? { clearcoat: 1, clearcoatRoughness: 0.085 } : {}),
      },
      true,
    )
  }
  createGlass() {
    return this.material(
      {
        color: 0x152939,
        metalness: 0.27,
        roughness: 0.105,
        envMapIntensity: 0.85,
        ...(this.detailed
          ? {
              transparent: true,
              opacity: 0.66,
              depthWrite: false,
              clearcoat: 0.85,
              clearcoatRoughness: 0.065,
            }
          : {}),
      },
      true,
    )
  }
  createTire() {
    return this.material({ color: 0x191a1d, metalness: 0, roughness: 0.86 })
  }
  createRim(color = 0xd0d5df) {
    return this.material({ color, metalness: 0.83, roughness: 0.24 })
  }
  createBrakeDisc() {
    return this.material({ color: 0x92979d, metalness: 0.78, roughness: 0.44 })
  }
  createBrakeCaliper() {
    return this.material({ color: 0xe32d19, metalness: 0.3, roughness: 0.36 })
  }
  createLightEmissive(color, intensity = 1) {
    return this.material({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.25 })
  }
}
