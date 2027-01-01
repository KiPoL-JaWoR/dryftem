import * as T from '../../three.js'

// Winter finish for the existing cars. The game's own materials stay
// untouched: each one gets a twin that is swapped in while SUDETY is drawn
// and follows its colour, brake lights and tuning every frame.
const body = `{
 vec3 cl=(uInv*vec4(sW,1.)).xyz,cn=normalize(mat3(uInv)*inverseTransformDirection(normal,viewMatrix));
 float n1=sNoise(cl.xz*3.3+cl.y*2.),n2=sNoise(cl.xz*17.+cl.y*13.);
 // Fresh snow settles on level panels; the bonnet is warm and stays wet.
 float warm=smoothstep(-.95,-1.25,cl.z)*(1.-smoothstep(.45,.8,abs(cl.x)));
 float lay=smoothstep(.62,.93,cn.y)*smoothstep(.42,.62,n1*.66+n2*.34+uSnowed*.42-warm*.38-.12)*uSnowed;
 // Powder sucked up behind the car clings to the tail and packs the arches.
 float tail=smoothstep(1.75,2.2,cl.z)*smoothstep(.98,.3,cl.y)*(.35+.65*n1);
 float w=min(length(vec2(cl.z+1.33,cl.y-.33)),length(vec2(cl.z-1.37,cl.y-.33)));
 float arch=(1.-smoothstep(.37,.47,w+.05*n2))*smoothstep(.31,.36,w)*step(.74,abs(cl.x));
 float cling=clamp((tail*.62+arch*.9)*smoothstep(.25,.6,n2+.35*n1),0.,1.)*uSnowed;
 float low=(1.-smoothstep(.16,.66,cl.y+.22*(n1-.5)))*uDirt;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.275,.26)*(.75+.5*n2),low*.6*(1.-S_CLEAN));
 roughnessFactor=mix(roughnessFactor,.82,low*.8*(1.-S_CLEAN));
 float snowy=clamp(max(lay,cling),0.,1.)*(1.-S_CLEAN*.75);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),snowy);
 roughnessFactor=mix(roughnessFactor,.93,snowy);metalnessFactor*=(1.-snowy)*(1.-low*.5);
 #ifdef S_GLASS
 diffuseColor.a=mix(diffuseColor.a,1.,snowy*.9);
 #endif
 sCover=max(snowy,low*.75*(1.-S_CLEAN));
}
`
export class SudetyVehicles {
  constructor(lighting) {
    this.lighting = lighting
    this.cars = new Map()
    this.solid = new T.MeshDepthMaterial({ side: T.DoubleSide })
    this.amount = 1
  }
  twin(m, U) {
    const { lighting } = this
    if (m.isMeshBasicMaterial) {
      const c = new T.MeshStandardMaterial({ map: m.map, transparent: m.transparent, roughness: 0.45, side: m.side })
      return lighting.dress(c, { key: 'decal', retro: 0.12, uniforms: U })
    }
    if (!m.isMeshStandardMaterial) return null
    const lamp = m.emissive.getHex() !== 0, c = m.clone(), glass = m.transparent
    // clone() keeps the pigment hook of the chameleon paint.
    c.onBeforeCompile = m.onBeforeCompile
    c.customProgramCacheKey = m.customProgramCacheKey
    c.userData = { lamp, boost: lamp || m.hot ? 3.2 : 1, chameleon: m.userData.chameleon }
    const clean = lamp ? 0.7 : 0
    lighting.dress(c, {
      key: 'body' + (glass ? 'G' : '') + clean, wrap: 0.03, uniforms: U,
      head: `uniform mat4 uInv;uniform float uSnowed,uDirt;float sCover=0.;\n#define S_CLEAN ${clean.toFixed(1)}\n${glass ? '#define S_GLASS\n' : ''}`,
      surface: body,
    })
    if (c.isMeshPhysicalMaterial) {
      const hook = c.onBeforeCompile
      c.onBeforeCompile = (s, r) => {
        hook(s, r)
        s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-sCover;\n#endif\n#include <lights_fragment_begin>')
      }
    }
    return c
  }
  wear(root) {
    let car = this.cars.get(root)
    if (!car) {
      car = { swaps: [], sprites: [], twins: new Map(), U: { uInv: { value: new T.Matrix4() }, uSnowed: { value: 1 }, uDirt: { value: 1 } }, on: false }
      this.cars.set(root, car)
    }
    if (car.on) return car
    car.on = true
    car.swaps.length = car.sprites.length = 0
    root.traverse((o) => {
      if (o.isSprite) { car.sprites.push([o, o.visible]); o.visible = false; return }
      if (!o.isMesh || Array.isArray(o.material)) return
      let twin = car.twins.get(o.material)
      if (twin === undefined) car.twins.set(o.material, (twin = this.twin(o.material, car.U)))
      if (!twin) return
      car.swaps.push([o, o.material, twin])
      o.material = twin
      o.userData.depth = this.solid
      if (!twin.transparent) o.layers.enable(2)
    })
    return car
  }
  strip(root) {
    const car = this.cars.get(root)
    if (!car?.on) return
    car.on = false
    for (const [o, m] of car.swaps) { o.material = m; o.layers.disable(2) }
    for (const [o, v] of car.sprites) o.visible = v
  }
  sync(root) {
    const car = this.cars.get(root)
    if (!car?.on) return
    root.updateMatrixWorld()
    car.U.uInv.value.copy(root.matrixWorld).invert()
    car.U.uSnowed.value = this.amount
    car.U.uDirt.value = this.amount ? 1 : 0.25
    for (const [m, t] of car.twins) {
      if (!t) continue
      if (m.isMeshBasicMaterial) { if (t.map !== m.map) { t.map = m.map; t.needsUpdate = true } continue }
      t.color.copy(m.color)
      t.emissive.copy(m.emissive)
      t.emissiveIntensity = m.emissiveIntensity * t.userData.boost
      t.roughness = m.roughness
      t.envMapIntensity = m.envMapIntensity
      t.opacity = m.opacity
      if (t.isMeshPhysicalMaterial) t.clearcoatRoughness = m.clearcoatRoughness
      if (t.userData.chameleon !== m.userData.chameleon) {
        // Repainted in the garage: rebuild this twin on the next visit.
        car.stale = true
      }
    }
    if (car.stale) {
      this.strip(root)
      for (const t of car.twins.values()) t?.dispose()
      car.twins.clear()
      car.stale = false
      this.wear(root)
    }
  }
  casters(root) { return (this.cars.get(root)?.swaps || []).filter(([o, , t]) => !t.transparent).map(([o]) => o) }
  release() { for (const root of this.cars.keys()) this.strip(root) }
  dispose() {
    this.release()
    for (const car of this.cars.values()) for (const t of car.twins.values()) t?.dispose()
    this.cars.clear()
    this.solid.dispose()
  }
}
