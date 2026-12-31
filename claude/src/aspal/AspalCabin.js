import * as T from '../../three.js'
import { SudetyCockpit } from '../sudety/SudetyCockpit.js'
import { SudetyCamera } from '../sudety/SudetyCamera.js'

// The modelled cockpits of SUDETY, lit by the sky, sun and lamps of ASPAL.
export class AspalCabin {
  constructor({ scene, renderer, settings, U, lighting }) {
    Object.assign(this, { scene, renderer, settings, U, lighting })
    const v = () => ({ value: new T.Vector3() }), three = (C) => ({ value: [new C(), new C(), new C()] })
    this.own = {
      uTime: { value: 0 }, uHorizon: v(), uGround: v(), uLampOn: { value: new T.Vector2() }, uKeyC: v(), uKeyD: v(),
      uSpot: three(T.Vector4), uSpotC: three(T.Vector3), uBeacP: v(), uBeacC: v(),
    }
    this.lit = { value: null }
    this.cockpit = new SudetyCockpit({ U: this.own, environment: () => scene.environment }, { uLit: this.lit, uSize: U.size })
    this.cockpit.rear.layers.enable(1)
    this.head = new SudetyCamera()
    this.frame = 0
  }
  size(w, h) {
    const p = this.settings.state.profile, samples = p === 'LOW' || p === 'MEDIUM' ? 0 : 4, key = [w, h, samples].join()
    this.mirror = { LOW: 0, MEDIUM: 0, HIGH: 128, ULTRA: 192 }[p] ?? 256
    if (key === this.key) return
    this.key = key
    this.target?.dispose()
    this.target = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples })
  }
  // Moves the driver's head and readies the cockpit. False until it is linked.
  update({ camera, car, inside, name, storm, night, motion, v, high, t, x = 0, spec, rpm, turn, calm, frame }) {
    const dt = this.last == null ? 0 : Math.min(0.05, Math.max(0, t - this.last))
    this.last = t
    if (!inside || !spec) { this.head.reset(); return false }
    const { U, own, cockpit, scene, renderer } = this
    this.size(U.size.value.x, U.size.value.y)
    this.lit.value = frame.texture
    if (!cockpit.prepare(spec, renderer, this.target)) return false
    const sway = this.head.update(dt, { car: motion, v, x, rpm, inside, calm, t })
    camera.rotation.x += sway.pitch; camera.rotation.z += sway.roll; camera.rotation.y -= sway.look; camera.position.y += sway.y
    camera.updateMatrixWorld()
    const haze = U.haze.value, sun = this.lighting.sunLight, on = U.lightOn.value
    own.uTime.value = t % 3600
    own.uHorizon.value.set(haze.r, haze.g, haze.b)
    own.uGround.value.copy(own.uHorizon.value).multiplyScalar(0.4)
    own.uLampOn.value.set(on * U.lampL.value, on * U.lampR.value)
    own.uKeyC.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * (night ? 0.22 : name === 'rain' || name === 'fog' ? 0.25 : 0.9))
    own.uKeyD.value.copy(U.sunDir.value)
    own.uBeacP.value.copy(U.patrolPos.value).setY(1.55); own.uBeacC.value.copy(U.beacon.value).multiplyScalar(4)
    const pose = { x: car.position.x, y: 0, z: car.position.z, yaw: -car.rotation.y }
    cockpit.update(dt, {
      car: motion, speed: v, rpm, gear: motion.reverse ? 'R' : v < 0.1 ? 'N' : motion.gear || Math.min(5, 1 + Math.floor(v / 9)),
      high, t, turn, sway, camera, pose, sky: { lamps: on, snow: 0, rain: U.wet.value || storm }, name, night,
    })
    if (this.mirror && this.frame++ % 2 === 0) {
      // Planar reflections belong to the main view, not to the mirrors.
      const fx = U.fx.value, planar = fx[6], seen = car.visible
      fx[6] = 0; car.visible = false
      cockpit.reflect(renderer, scene, pose, this.mirror)
      fx[6] = planar; car.visible = seen
      renderer.setRenderTarget(null)
    } else if (!this.mirror && this.plain !== name) {
      // Light profiles: the glass shows plain sky instead of a second view.
      this.plain = name
      const c = renderer.getClearColor(new T.Color()), a = renderer.getClearAlpha()
      renderer.setClearColor(haze.clone().multiplyScalar(0.42), 1); renderer.setRenderTarget(cockpit.mirror); renderer.clear()
      renderer.setClearColor(c, a); renderer.setRenderTarget(null)
    }
    if (this.mirror) this.plain = ''
    return true
  }
  render(renderer) {
    this.cockpit.render(renderer, this.target)
    return this.target.texture
  }
}
