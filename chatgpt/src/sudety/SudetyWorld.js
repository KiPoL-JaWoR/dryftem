import * as T from '../../three.js'
import { weather as finish } from '../vehicles/Finish.js'
import { SudetyLighting } from './SudetyLighting.js'
import { bakeTiles } from './SudetyTextures.js'
import { ground, roadMaterial, terrain } from './SudetyRoad.js'
import { SudetyForest } from './SudetyForest.js'
import { SudetyProps, house } from './SudetyProps.js'
import { SudetyWeather } from './SudetyWeather.js'
import { SudetyParticles, SudetyTracks } from './SudetyParticles.js'
import { SudetyVehicles } from './SudetyVehicles.js'
import { SudetyPostFX } from './SudetyPostFX.js'
import { SudetyCockpit } from './SudetyCockpit.js'
import { SudetyCamera } from './SudetyCamera.js'

// SUDETY - night pass. Owns everything drawn on this route and nothing else:
// enter() takes over the shared scene, leave() returns it as it was, and
// dispose() frees the GPU memory once another track is being driven.
const quality = {
  LOW: { samples: 0, fogScale: 0.25, steps: 9, shafts: false, bloom: false, flakes: 3000, particles: 0.35, reach: 24, density: 0.45, step: 1, beams: 1, ao: 0, mirror: 0, coverage: false },
  MEDIUM: { samples: 0, fogScale: 0.34, steps: 11, shafts: false, bloom: true, flakes: 6500, particles: 0.6, reach: 34, density: 0.75, step: 1, beams: 1, ao: 0, mirror: 0, coverage: false },
  HIGH: { samples: 4, fogScale: 0.5, steps: 16, shafts: false, bloom: true, flakes: 15000, particles: 1, reach: 48, density: 1, step: 0.5, beams: 1, ao: 6, mirror: 128, coverage: true },
  ULTRA: { samples: 4, fogScale: 0.5, steps: 24, shafts: true, bloom: true, flakes: 24000, particles: 1.3, reach: 56, density: 1, step: 0.5, beams: 2, ao: 8, mirror: 192, coverage: true },
  EXTREME: { samples: 4, fogScale: 0.5, steps: 30, shafts: true, bloom: true, flakes: 30000, particles: 1.5, reach: 62, density: 1, step: 0.5, beams: 2, ao: 10, mirror: 256, coverage: true },
  CINEMATIC: { samples: 4, fogScale: 0.5, steps: 36, shafts: true, bloom: true, flakes: 36000, particles: 1.7, reach: 66, density: 1, step: 0.5, beams: 2, ao: 12, mirror: 256, coverage: true },
}

export class SudetyWorld {
  constructor({ scene, camera, renderer, settings, center, hidden, extra = () => [] }) {
    Object.assign(this, { scene, camera, renderer, settings, center, hidden, extra })
    this.active = false
    this.built = false
    this.cells = new Map()
    this.lift = 0
  }

  build() {
    if (this.built) return
    this.built = true
    const { renderer } = this
    this.light = new SudetyLighting(renderer)
    this.tiles = bakeTiles(renderer, 8)
    this.post = new SudetyPostFX(renderer, this.light)
    this.road = roadMaterial(this.light, this.tiles)
    this.forest = new SudetyForest(renderer, this.light)
    this.props = new SudetyProps(this.light)
    this.weather = new SudetyWeather(this.light, this.post.shared)
    this.particles = new SudetyParticles(this.light, this.post.shared, this.tiles)
    this.tracks = new SudetyTracks(this.light, this.tiles)
    this.vehicles = new SudetyVehicles(this.light)
    this.cockpit = new SudetyCockpit(this.light, this.post.shared)
    this.head = new SudetyCamera()
    this.frame = 0
    this.post.air.add(this.particles.mesh, this.weather.mesh)
    this.group = new T.Group()
    this.group.add(this.light.sky, this.forest.group, this.tracks.mesh)
    this.light.weather('default')
    this.resize()
  }

  // Shaders are linked in the background while the menu is still open.
  async warm(car) {
    this.build()
    const { scene } = this, parent = new T.Scene()
    parent.environment = this.light.environment('default')
    this.sync([[0, { posts: [], trees: [] }]])
    this.vehicles.wear(car)
    const list = [...this.group.children, ...this.cells.values()].map((o) => o.group || o)
    for (const o of list) parent.add(o)
    // Wreckage shares its materials with these copies.
    for (const o of this.extra()) parent.add(o.clone())
    const at = car.parent
    parent.add(car)
    for (const l of scene.children.filter((o) => o.isLight)) parent.add(l.clone())
    const size = this.renderer.output.size
    this.post.setSize(size.x, size.y, this.q)
    this.renderer.setRenderTarget(this.post.world)
    let done
    try { done = this.renderer.compileAsync(parent, this.camera) } finally {
      this.renderer.setRenderTarget(null)
      at?.add(car)
      this.vehicles.release()
      for (const o of list) this.group.add(o)
      if (this.cells.has(0)) this.drop(0)
    }
    await done
  }

  enter() {
    if (this.active) return
    this.build()
    this.active = true
    const { scene, renderer } = this
    scene.add(this.group)
    // Existing lights stay in the scene at zero strength, so the programs of
    // materials shared with the other tracks are not rebuilt.
    this.saved = { lights: [], environment: scene.environment, background: scene.background, exposure: renderer.toneMappingExposure, hidden: this.hidden().map((o) => [o, o.visible]), fov: this.camera.fov }
    scene.traverse((o) => { if (o.isLight) this.saved.lights.push([o, o.intensity]) })
    this.particles.reset()
    this.tracks.reset()
    this.resize()
    this.last = null
    this.head.reset()
  }

  leave() {
    if (!this.active) return
    this.active = false
    const { scene, renderer, saved } = this
    scene.remove(this.group)
    this.vehicles.release()
    for (const [l, i] of saved.lights) { l.intensity = i; l.layers.disable(2) }
    for (const [o, v] of saved.hidden) o.visible = v
    scene.environment = saved.environment
    scene.background = saved.background
    renderer.toneMappingExposure = saved.exposure
    this.camera.fov = saved.fov
    this.camera.updateProjectionMatrix()
    this.cabin = false
    // Frame buffers and shadow maps are the bulk of the memory.
    this.post.free()
    this.light.resize(0, 1)
  }

  resize() {
    if (!this.built) return
    const { settings, renderer } = this, s = settings.state, q = { ...(quality[s.profile] || quality.HIGH) }, fx = settings.fx
    q.bloom &&= !!fx[12]
    // The beams always scatter in fog; the volumetric switch adds shadows.
    if (!fx[9]) q.shafts = false
    if (!fx[3]) q.ao = 0
    const fine = this.q && this.q.step !== q.step
    this.q = q
    const size = renderer.output.size
    if (this.active) {
      this.post.setSize(size.x, size.y, q)
      this.light.resize(fx[5] ? this.settings.get('shadowSize') : 0, q.beams)
    }
    this.post.U.uAO.value = q.ao
    this.post.U.uGrade.value = fx[11]
    this.post.U.uBlur.value = fx[10] ? s.blurSamples : 0
    this.road.userData.own.uRelief.value = fx[1] ? 1 : 0.25
    this.road.userData.own.uSparkle.value = fx[7] ? 1 : 0
    this.forest.quality(q)
    if (fine) for (const n of [...this.cells.keys()]) this.drop(n)
    this.placed = null
  }

  drop(n) {
    const c = this.cells.get(n)
    this.group.remove(c.group)
    c.group.traverse((o) => o.geometry?.dispose())
    this.cells.delete(n)
  }

  // Follows the game's own list of road pieces and their obstacles.
  sync(list) {
    const want = new Map(list)
    let changed = false
    for (const n of [...this.cells.keys()]) if (!want.has(n)) { this.drop(n); this.props.poles?.delete(n - 1); changed = true }
    for (const [n, { posts, trees }] of want) {
      if (this.cells.has(n)) continue
      const { center } = this, group = new T.Group(), land = new T.Mesh(terrain(n, center, this.q.step), this.road)
      land.renderOrder = 1
      const props = this.props.build(n, center, posts, trees)
      group.add(land, props.group)
      const homes = [n - 1, n, n + 1, n + 2].map(house).filter(Boolean)
      const keep = (s, u) => homes.some((h) => { const d = h.s - s, e = u * h.side; return d > -11 && d < 52 && e > 4 && e < 40 - Math.max(0, d - 11) * 0.5 })
      this.cells.set(n, { n, group, caster: props.caster, lights: props.lights, ...this.forest.plant(n, trees, center, keep) })
      this.group.add(group)
      changed = true
    }
    if (changed) this.placed = null
  }

  look(name) {
    this.sky = this.light.weather(name)
    finish.uCarWet.value = this.sky.rain ? 1 : 0
    this.skyName = name
  }

  // Ground height under the car, zero anywhere on the road.
  height(z, x) { return ground(z, x) }

  draw({ X, z, x, yaw, inside, v, slip, t, high, brake, motion, car, others, unit, golf, weather, still, spec, rpm = 0, turn = 0, calm, rivals = [] }) {
    const { light, camera, scene, renderer, post, q } = this, U = light.U, fx = this.settings.fx
    this.look(weather)
    const dt = this.last == null ? 0 : Math.min(0.05, Math.max(0, t - this.last))
    this.last = t
    U.uTime.value = t % 3600
    const y = Math.abs(x) > 4.5 ? this.height(z, x) * 0.8 : 0
    this.lift += (y - this.lift) * (still ? 1 : 1 - Math.exp(-dt * 9))
    camera.position.y += this.lift
    // The driver's head answers to the forces, outside it is only a hint.
    const sway = this.head.update(dt, { car: motion, v, x, rpm, inside, calm: calm || still, t }), part = inside ? 1 : 0.35
    // Replays place and zoom the camera themselves.
    if (!still) {
      camera.rotation.x += sway.pitch * part
      camera.rotation.z += sway.roll * part
      if (inside) camera.rotation.y -= sway.look
      camera.position.y += sway.y * part
    }
    if (!still && Math.abs(camera.fov - this.saved.fov - sway.fov) > 0.02) { camera.fov = this.saved.fov + sway.fov; camera.updateProjectionMatrix() }
    // Never let the chase camera sink into a bank.
    const cs = -camera.position.z, floor = this.height(cs, camera.position.x - this.center(cs)) + 0.35
    if (!inside && camera.position.y < floor) camera.position.y = floor
    car.position.set(X, this.lift, -z)
    car.rotation.y = -yaw
    car.userData.lights(!!this.sky.lamps)
    car.userData.update(motion, brake, fx[2], true, this.sky.rain ? 1 : 0)
    car.visible = !inside
    const flash = unit?.lamp.intensity || 0
    for (const l of this.saved.lights) { l[0].intensity = 0; l[0].layers.enable(2) }
    for (const [o] of this.saved.hidden) o.visible = false
    scene.background = null
    scene.environment = light.environment(this.skyName in this.known ? this.skyName : 'default')
    renderer.toneMappingExposure = this.sky.exposure
    light.car(X, this.lift, -z, yaw, -0.006 - 0.01 * (motion.longG || 0) * (still ? 0 : 1), motion, brake, high, golf)
    this.vehicles.amount = this.sky.bare ? 0 : this.sky.rain || this.skyName === 'day' ? 0.35 : 0.55 + 0.45 * this.sky.snow
    this.vehicles.wear(car); this.vehicles.sync(car)
    for (const o of others) if (o.visible) { this.vehicles.wear(o); this.vehicles.sync(o) }
    if (unit?.car.visible) {
      const c = unit.lamp.color, p = unit.car.position
      U.uBeacP.value.set(p.x, 1.55, p.z)
      U.uBeacC.value.set(c.r, c.g, c.b).multiplyScalar(flash * 0.8)
    } else U.uBeacC.value.set(0, 0, 0)

    const own = this.road.userData.own
    own.uCar.value.set(X, -z, Math.sin(yaw), Math.cos(yaw))
    own.uCarOn.value = 1
    own.uWet.value = this.sky.rain ? 1 : 0
    own.uFresh.value = this.sky.snow
    light.sky.position.copy(camera.position)

    if (!this.placed || Math.hypot(this.placed[0] - X, this.placed[1] + z) > 5) {
      this.placed = [X, -z]
      this.forest.arrange([...this.cells.values()], X, -z)
      this.forest.group.visible = true
    }
    // Three nearest lamps and windows light the scene.
    const near = []
    for (const c of this.cells.values()) for (const l of c.lights) near.push([Math.hypot(l.x - X, l.z + z), l])
    near.sort((a, b) => a[0] - b[0])
    for (let i = 0; i < 3; i++) {
      const l = near[i]?.[1], dim = this.skyName === 'day' || this.skyName === 'dry' ? 0.02 : 1
      if (l) { U.uSpot.value[i].set(l.x, l.y, l.z, 0); U.uSpotC.value[i].fromArray(l.color).multiplyScalar(l.power * dim) } else U.uSpotC.value[i].set(0, 0, 0)
    }
    const pose = { x: X, y: this.lift, z: -z, yaw }
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    this.weather.update(dt, camera, this.sky, U, pose, fx[8] ? q.flakes : 0, still)
    this.tracks.update(pose, motion, this.lift < 0.05 && !this.sky.rain && !this.sky.bare)
    const chimneys = [...this.cells.values()].map((c) => c.lights.smoke).filter(Boolean)
    this.particles.update(dt, pose, motion, U.uWind.value, this.sky, this.weather.gust, fx[8] || fx[13] ? q.particles : 0, chimneys, camera, rivals)

    if (light.size > 0) {
      const casters = [...this.forest.casters, ...[...this.cells.values()].map((c) => c.caster)]
      const bodies = [car, ...others].flatMap((o) => this.vehicles.casters(o))
      const seen = car.visible
      car.visible = true
      light.shadows(scene, [...casters, ...bodies], new T.Vector3(X + Math.sin(yaw) * 14, 0, -z - Math.cos(yaw) * 14))
      car.visible = seen
    }
    post.U.uSpeed.value = v / 43
    post.U.uTurn.value = slip
    post.U.uNight.value = this.sky.exposure > 1 ? 1 : 0
    this.cabin = inside && !!spec && this.cockpit.prepare(spec, renderer, post.cabin)
    const cockpit = this.cabin ? this.cockpit : null
    if (cockpit) {
      const night = this.sky.exposure > 1
      cockpit.update(dt, { car: motion, speed: v, rpm, gear: motion.reverse ? 'R' : v < 0.1 ? 'N' : motion.gear || Math.min(5, 1 + Math.floor(v / 9)), high, t, turn, sway, camera, pose, sky: this.sky, name: this.skyName, night })
      if (q.mirror && this.frame++ % 2 === 0) cockpit.reflect(renderer, scene, pose, q.mirror)
    }
    const bloom = q.bloom ? 0.11 * (this.settings.state.bloomIntensity || 0.6) : 0
    // A patrol car right behind would swallow the chase camera.
    const close = inside ? [] : others.filter((o) => o.visible && Math.hypot(o.position.x - camera.position.x, o.position.z - camera.position.z) < 2.9)
    for (const o of close) o.visible = false
    post.render(scene, camera, cockpit, bloom)
    for (const o of close) o.visible = true
  }

  dispose() {
    this.leave()
    if (!this.built) return
    this.built = false
    for (const n of [...this.cells.keys()]) this.drop(n)
    for (const o of [this.light, this.post, this.road, this.forest, this.props, this.weather, this.particles, this.tracks, this.vehicles, this.tiles.snow, this.tiles.grit, this.cockpit]) o?.dispose()
    this.cockpit = null
  }
}
SudetyWorld.prototype.known = { default: 1, night: 1, snow: 1, day: 1, sunset: 1, rain: 1, fog: 1, hurricane: 1, dry: 1, drynight: 1 }
